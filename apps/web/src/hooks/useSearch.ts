import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { Medicine, MedicineAlternative } from '../types';

interface SearchResponse {
  medicines: Medicine[];
  total: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapBackendMedicine(raw: any): Medicine {
  if (raw && typeof raw.name === 'string' && typeof raw.dosageForm === 'string') {
    return raw as Medicine;
  }

  const comps = Array.isArray(raw?.compositions) ? raw.compositions : [];
  const compositionSummary =
    comps.length > 0
      ? comps
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((c: any) => `${c.ingredientName} (${c.strengthValue}${c.strengthUnit})`)
          .join(' + ')
      : raw?.genericLabel || '';

  const firstStrength =
    comps.length > 0
      ? comps
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((c: any) => `${c.strengthValue} ${c.strengthUnit}`)
          .join(' + ')
      : '';

  return {
    id: raw.id,
    name: raw.brandName || raw.name || 'Unknown Medicine',
    brandName: raw.brandName,
    genericName: compositionSummary || raw.brandName || '',
    manufacturer: raw.manufacturerName || raw.manufacturer?.name || raw.manufacturer || 'Verified Manufacturer',
    dosageForm: raw.dosageFormName || raw.dosageForm?.name || raw.dosageForm || 'Tablet',
    strength: firstStrength || raw.strength || '',
    route: raw.route || 'ORAL',
    releaseProfile: raw.releaseProfile || 'IR',
    isGeneric: Boolean(raw.isGeneric),
    isPmbjp: Boolean(raw.pmbjpDrugCode) || Boolean(raw.isPmbjp),
    mrpPaise: raw.mrpPaise ?? 0,
    compositionSummary,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ingredients: comps.map((c: any, idx: number) => ({
      ingredientId: c.ingredientId ?? idx + 1,
      name: c.ingredientName || c.name || '',
      strength: String(c.strengthValue ?? c.strength ?? ''),
      unit: c.strengthUnit || c.unit || 'mg',
      saltName: c.saltName ?? undefined,
    })),
    classId: raw.classId,
  };
}

export const useSearch = (query: string) => {
  const trimmed = query.trim();

  return useQuery<SearchResponse, Error>({
    queryKey: ['search', trimmed],
    queryFn: async () => {
      if (!trimmed) {
        return { medicines: [], total: 0 };
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await apiClient.get<any>(`/medicines/search?q=${encodeURIComponent(trimmed)}`);
      if (Array.isArray(res?.medicines)) {
        return res as SearchResponse;
      }
      const items = Array.isArray(res?.items) ? res.items.map(mapBackendMedicine) : [];
      return { medicines: items, total: res?.total ?? items.length };
    },
    enabled: trimmed.length > 1,
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });
};

export const useMedicineDetail = (id: string | undefined) => {
  return useQuery<Medicine, Error>({
    queryKey: ['medicine', id],
    queryFn: async () => {
      if (!id) throw new Error('Medicine ID is required');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await apiClient.get<any>(`/medicines/${id}`);
      return mapBackendMedicine(res);
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });
};

export const useMedicineSubstitutes = (id: string | undefined) => {
  return useQuery<{ substitutes: MedicineAlternative[] }, Error>({
    queryKey: ['medicine-substitutes', id],
    queryFn: async () => {
      if (!id) throw new Error('Medicine ID is required');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await apiClient.get<any>(`/medicines/${id}/alternatives`);
      if (Array.isArray(res?.substitutes)) {
        return res as { substitutes: MedicineAlternative[] };
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const alts: MedicineAlternative[] = Array.isArray(res?.alternatives)
        ? res.alternatives
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .filter((a: any) => a.tier === 'A' || a.tier === 'B')
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((a: any) => ({
              medicine: mapBackendMedicine(a.medicine),
              tier: a.tier,
              reasons: Array.isArray(a.reasons) ? a.reasons : [],
              pricePaise: a.bestPricePaise ?? a.medicine?.mrpPaise ?? 0,
              savingsPercentage: a.savingsPercentage ?? 0,
              isPmbjp: Boolean(a.medicine?.pmbjpDrugCode) || Boolean(a.medicine?.isPmbjp),
              validatorName: a.isClassApproved ? 'Pharmacist Reviewed' : undefined,
            }))
        : [];
      return { substitutes: alts };
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 15,
  });
};
