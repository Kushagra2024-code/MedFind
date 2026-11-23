import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { Pharmacy } from '../types';

interface NearbyParams {
  lat?: number;
  lng?: number;
  radiusKm?: number;
  medicineId?: string;
  pmbjpOnly?: boolean;
}

interface NearbyResponse {
  pharmacies: Pharmacy[];
}

export const useNearby = (params: NearbyParams = {}) => {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    if (params.lat && params.lng) {
      setUserLocation({ lat: params.lat, lng: params.lng });
      return;
    }

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          setGeoError(error.message);
          // Fallback to default coordinates (Bangalore center)
          setUserLocation({ lat: 12.9716, lng: 77.5946 });
        },
        { timeout: 8000, enableHighAccuracy: false }
      );
    } else {
      setUserLocation({ lat: 12.9716, lng: 77.5946 });
    }
  }, [params.lat, params.lng]);

  const activeLat = params.lat || userLocation?.lat;
  const activeLng = params.lng || userLocation?.lng;

  const query = useQuery<NearbyResponse, Error>({
    queryKey: ['pharmacies-nearby', activeLat, activeLng, params.radiusKm, params.medicineId, params.pmbjpOnly],
    queryFn: async () => {
      const q = new URLSearchParams();
      if (activeLat) q.append('lat', activeLat.toString());
      if (activeLng) q.append('lng', activeLng.toString());
      if (params.radiusKm) q.append('radiusKm', params.radiusKm.toString());
      if (params.medicineId) q.append('medicineId', params.medicineId);
      if (params.pmbjpOnly) q.append('pmbjpOnly', 'true');

      return apiClient.get<NearbyResponse>(`/pharmacies/nearby?${q.toString()}`);
    },
    enabled: !!activeLat && !!activeLng,
    staleTime: 1000 * 30, // 30s max freshness per plan
  });

  return {
    ...query,
    userLocation,
    geoError,
  };
};
