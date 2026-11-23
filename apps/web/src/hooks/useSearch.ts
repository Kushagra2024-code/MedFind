import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { Medicine } from '../types';

interface SearchResponse {
  medicines: Medicine[];
  total: number;
}

export const useSearch = (query: string) => {
  const trimmed = query.trim();

  return useQuery<SearchResponse, Error>({
    queryKey: ['search', trimmed],
    queryFn: async () => {
      if (!trimmed) {
        return { medicines: [], total: 0 };
      }
      return apiClient.get<SearchResponse>(`/search?q=${encodeURIComponent(trimmed)}`);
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
      return apiClient.get<Medicine>(`/medicines/${id}`);
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });
};

export const useMedicineSubstitutes = (id: string | undefined) => {
  return useQuery<{ substitutes: import('../types').MedicineAlternative[] }, Error>({
    queryKey: ['medicine-substitutes', id],
    queryFn: async () => {
      if (!id) throw new Error('Medicine ID is required');
      return apiClient.get<{ substitutes: import('../types').MedicineAlternative[] }>(
        `/medicines/${id}/substitutes`
      );
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 15,
  });
};
