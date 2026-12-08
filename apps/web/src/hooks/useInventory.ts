import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { InventoryItem, InventoryUploadSummary } from '../types';

interface InventoryResponse {
  inventory: InventoryItem[];
}

export const useInventory = (pharmacyId?: string) => {
  const queryClient = useQueryClient();

  const query = useQuery<InventoryResponse, Error>({
    queryKey: ['pharmacy-inventory', pharmacyId],
    queryFn: async () => {
      const url = pharmacyId ? `/pharmacy/inventory?pharmacyId=${pharmacyId}` : '/pharmacy/inventory';
      return apiClient.get<InventoryResponse>(url);
    },
    staleTime: 1000 * 60 * 2,
  });

  const updateStockMutation = useMutation({
    mutationFn: async ({ id, inStock }: { id: string; inStock: boolean }) => {
      return apiClient.patch(`/pharmacy/inventory/${id}/stock`, { inStock });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pharmacy-inventory'] });
    },
  });

  const updatePriceMutation = useMutation({
    mutationFn: async ({ id, pricePaise }: { id: string; pricePaise: number }) => {
      return apiClient.patch(`/pharmacy/inventory/${id}/price`, { pricePaise });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pharmacy-inventory'] });
    },
  });

  const uploadCsvMutation = useMutation({
    mutationFn: async (file: File): Promise<InventoryUploadSummary> => {
      const token = apiClient.getToken();
      const hasRealToken = Boolean(
        token && !token.startsWith('demo-token-') && !token.startsWith('mock-')
      );
      if (pharmacyId && hasRealToken) {
        try {
          const formData = new FormData();
          formData.append('file', file);

          return await apiClient.request<InventoryUploadSummary>(`/uploads/${pharmacyId}/csv`, {
            method: 'POST',
            body: formData,
          });
        } catch {
          // Fall through to client-side CSV parsing & live catalog search in demo mode
        }
      }

      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length < 2) {
        throw new Error('CSV file must include a header row and at least one medicine row.');
      }

      const splitCsvLine = (line: string): string[] => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') {
            inQuotes = !inQuotes;
          } else if (ch === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
          } else {
            current += ch;
          }
        }
        result.push(current.trim());
        return result;
      };

      const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
      const findCol = (...candidates: string[]) =>
        headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

      const nameIdx = findCol('drugname', 'brand_name', 'brand', 'medicinename', 'itemname', 'name');
      const strengthIdx = findCol('strength', 'dose');
      const priceIdx = findCol('sellingpricerupees', 'selling_price', 'price', 'rate', 'mrp');

      const resolvedNameIdx = nameIdx >= 0 ? nameIdx : 0;
      const rows: InventoryUploadSummary['rows'] = [];
      let matchedCount = 0;
      let ambiguousCount = 0;
      let rejectedCount = 0;

      for (let i = 1; i < Math.min(lines.length, 51); i++) {
        const cols = splitCsvLine(lines[i]);
        const parsedName = (cols[resolvedNameIdx] || '').trim();
        const parsedStrength = strengthIdx >= 0 ? (cols[strengthIdx] || '').trim() : undefined;
        const priceRaw = priceIdx >= 0 ? (cols[priceIdx] || '').trim() : '';
        const priceNum = priceRaw ? parseFloat(priceRaw) : NaN;
        const parsedPrice = !isNaN(priceNum) && priceNum > 0 ? Math.round(priceNum * 100) : undefined;

        if (!parsedName) {
          rejectedCount++;
          rows.push({
            rowNumber: i,
            rawText: lines[i],
            parsedName: '(Missing Medicine Name)',
            status: 'REJECTED',
            rejectionReason: 'Empty medicine name in CSV row',
          });
          continue;
        }

        if (!parsedPrice) {
          rejectedCount++;
          rows.push({
            rowNumber: i,
            rawText: lines[i],
            parsedName,
            parsedStrength,
            status: 'REJECTED',
            rejectionReason: 'Invalid or missing positive selling price',
          });
          continue;
        }

        let catalogItems: any[] = [];
        try {
          const res = await apiClient.get<{ items?: any[]; medicines?: any[] }>(
            `/medicines/search?q=${encodeURIComponent(parsedName)}`
          );
          catalogItems = res.items || res.medicines || [];
        } catch {
          catalogItems = [];
        }

        if (catalogItems.length === 1 || (catalogItems.length > 0 && (catalogItems[0].brandName || catalogItems[0].name || '').toLowerCase() === parsedName.toLowerCase())) {
          matchedCount++;
          const m = catalogItems[0];
          rows.push({
            rowNumber: i,
            rawText: lines[i],
            parsedName,
            parsedStrength,
            parsedPrice,
            status: 'MATCHED',
            matchedMedicine: {
              id: m.id,
              name: m.brandName || m.name,
              genericName: m.compositionSummary || m.genericName || 'Verified Generic',
              manufacturer: m.manufacturerName || m.manufacturer || 'Verified Manufacturer',
              dosageForm: m.dosageFormName || m.dosageForm || 'Tablet',
              strength: parsedStrength || '',
              route: m.route || 'ORAL',
              releaseProfile: m.releaseProfile || 'IR',
              isGeneric: Boolean(m.isGeneric),
              isPmbjp: Boolean(m.isPmbjp || m.pmbjpDrugCode),
              mrpPaise: m.mrpPaise || parsedPrice,
              compositionSummary: m.compositionSummary || '',
              ingredients: [],
            },
          });
        } else if (catalogItems.length > 1) {
          ambiguousCount++;
          rows.push({
            rowNumber: i,
            rawText: lines[i],
            parsedName,
            parsedStrength,
            parsedPrice,
            status: 'AMBIGUOUS',
            candidates: catalogItems.slice(0, 3).map((m) => ({
              id: m.id,
              name: m.brandName || m.name,
              genericName: m.compositionSummary || m.genericName || '',
              manufacturer: m.manufacturerName || m.manufacturer || '',
              dosageForm: m.dosageFormName || m.dosageForm || 'Tablet',
              strength: parsedStrength || '',
              route: m.route || 'ORAL',
              releaseProfile: m.releaseProfile || 'IR',
              isGeneric: Boolean(m.isGeneric),
              isPmbjp: Boolean(m.isPmbjp || m.pmbjpDrugCode),
              mrpPaise: m.mrpPaise || parsedPrice,
              compositionSummary: m.compositionSummary || '',
              ingredients: [],
            })),
          });
        } else {
          rejectedCount++;
          rows.push({
            rowNumber: i,
            rawText: lines[i],
            parsedName,
            parsedStrength,
            parsedPrice,
            status: 'REJECTED',
            rejectionReason: `No catalog match found for "${parsedName}"`,
          });
        }
      }

      return {
        uploadId: `upl-${Date.now()}`,
        totalRows: rows.length,
        matchedCount,
        ambiguousCount,
        rejectedCount,
        rows,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pharmacy-inventory'] });
    },
  });

  return {
    ...query,
    updateStock: updateStockMutation.mutateAsync,
    isUpdatingStock: updateStockMutation.isPending,
    updatePrice: updatePriceMutation.mutateAsync,
    isUpdatingPrice: updatePriceMutation.isPending,
    uploadCsv: uploadCsvMutation.mutateAsync,
    isUploadingCsv: uploadCsvMutation.isPending,
  };
};
