import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { InventoryItem, InventoryUploadSummary } from '../types';

const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

interface InventoryResponse {
  inventory: InventoryItem[];
}

interface ApiInventoryItem {
  id: string;
  medicineId: string;
  status: 'IN_STOCK' | 'LOW' | 'OUT' | 'UNKNOWN';
  quantity?: number | null;
  pricePaise?: number | null;
  lastConfirmedAt?: string;
  freshnessBand?: 'FRESH' | 'AGING' | 'STALE';
  medicine?: {
    id?: string;
    brandName?: string;
    dosageFormName?: string;
    mrpPaise?: number | null;
  };
}

export const useInventory = (pharmacyId?: string) => {
  const queryClient = useQueryClient();

  const query = useQuery<InventoryResponse, Error>({
    queryKey: ['pharmacy-inventory', pharmacyId],
    enabled: Boolean(pharmacyId) || IS_DEMO_MODE,
    queryFn: async () => {
      if (!pharmacyId) {
        return apiClient.get<InventoryResponse>('/pharmacy/inventory');
      }

      const res = await apiClient.get<{ items?: ApiInventoryItem[]; inventory?: InventoryItem[] }>(
        `/pharmacies/${pharmacyId}/inventory`
      );
      if (Array.isArray(res.inventory)) {
        return { inventory: res.inventory };
      }

      const items = Array.isArray(res.items) ? res.items : [];
      return {
        inventory: items.map((item) => ({
          id: item.id,
          medicineId: item.medicineId,
          medicineName: item.medicine?.brandName || 'Medicine',
          brandName: item.medicine?.brandName,
          dosageForm: item.medicine?.dosageFormName || 'Unit',
          strength: '',
          inStock: item.status === 'IN_STOCK' || item.status === 'LOW',
          quantity: item.quantity ?? (item.status === 'IN_STOCK' ? 1 : 0),
          pricePaise: item.pricePaise ?? item.medicine?.mrpPaise ?? 0,
          mrpPaise: item.medicine?.mrpPaise ?? item.pricePaise ?? 0,
          lastConfirmedAt: item.lastConfirmedAt || new Date().toISOString(),
          freshness: item.freshnessBand || 'STALE',
        })),
      };
    },
    staleTime: 1000 * 60 * 2,
  });

  const findCachedItem = (idOrMedicineId: string): InventoryItem | undefined => {
    const cached = queryClient.getQueryData<InventoryResponse>(['pharmacy-inventory', pharmacyId]);
    return cached?.inventory?.find(
      (item) => item.id === idOrMedicineId || item.medicineId === idOrMedicineId
    );
  };

  const updateStockMutation = useMutation({
    mutationFn: async ({ id, inStock }: { id: string; inStock: boolean }) => {
      if (!pharmacyId) {
        throw new Error('No pharmacy linked to this account.');
      }
      const existing = findCachedItem(id);
      const medicineId = existing?.medicineId || id;
      return apiClient.put(`/pharmacies/${pharmacyId}/inventory/${medicineId}`, {
        status: inStock ? 'IN_STOCK' : 'OUT',
        quantity: inStock ? Math.max(1, existing?.quantity ?? 1) : 0,
        ...(existing?.pricePaise && existing.pricePaise > 0
          ? { pricePaise: existing.pricePaise }
          : {}),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pharmacy-inventory'] });
    },
  });

  const updatePriceMutation = useMutation({
    mutationFn: async ({ id, pricePaise }: { id: string; pricePaise: number }) => {
      if (!pharmacyId) {
        throw new Error('No pharmacy linked to this account.');
      }
      const existing = findCachedItem(id);
      const medicineId = existing?.medicineId || id;
      return apiClient.put(`/pharmacies/${pharmacyId}/inventory/${medicineId}`, {
        status: existing ? (existing.inStock ? 'IN_STOCK' : 'OUT') : 'IN_STOCK',
        quantity: existing?.quantity ?? 1,
        pricePaise,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pharmacy-inventory'] });
    },
  });

  const uploadCsvMutation = useMutation({
    mutationFn: async (file: File): Promise<InventoryUploadSummary> => {
      if (!IS_DEMO_MODE) {
        if (!pharmacyId) {
          throw new Error('Please register or link a pharmacy before uploading CSV inventory.');
        }
        const formData = new FormData();
        formData.append('file', file);
        return apiClient.request<InventoryUploadSummary>(`/uploads/${pharmacyId}/csv`, {
          method: 'POST',
          body: formData,
        });
      }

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
          // Demo-only client-side CSV parsing fallback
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

        interface SearchCatalogItem {
          id: string;
          brandName?: string;
          name?: string;
          compositionSummary?: string;
          genericName?: string;
          manufacturerName?: string;
          manufacturer?: string;
          dosageFormName?: string;
          dosageForm?: string;
          route?: string;
          releaseProfile?: string;
          isGeneric?: boolean;
          isPmbjp?: boolean;
          pmbjpDrugCode?: string | null;
          mrpPaise?: number | null;
        }

        let catalogItems: SearchCatalogItem[];
        try {
          const res = await apiClient.get<{
            items?: SearchCatalogItem[];
            medicines?: SearchCatalogItem[];
          }>(`/medicines/search?q=${encodeURIComponent(parsedName)}`);
          catalogItems = res.items || res.medicines || [];
        } catch {
          catalogItems = [];
        }

        const toMedicine = (m: SearchCatalogItem) => ({
          id: m.id,
          name: m.brandName || m.name || parsedName,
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
        });

        if (
          catalogItems.length === 1 ||
          (catalogItems.length > 0 &&
            (catalogItems[0].brandName || catalogItems[0].name || '').toLowerCase() ===
              parsedName.toLowerCase())
        ) {
          matchedCount++;
          rows.push({
            rowNumber: i,
            rawText: lines[i],
            parsedName,
            parsedStrength,
            parsedPrice,
            status: 'MATCHED',
            matchedMedicine: toMedicine(catalogItems[0]),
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
            candidates: catalogItems.slice(0, 3).map(toMedicine),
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
