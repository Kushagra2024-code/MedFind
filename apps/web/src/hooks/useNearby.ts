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
          // Fallback to default coordinates (Lucknow demo region)
          setUserLocation({ lat: 26.8467, lng: 80.9462 });
        },
        { timeout: 8000, enableHighAccuracy: false }
      );
    } else {
      setUserLocation({ lat: 26.8467, lng: 80.9462 });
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
      const radiusMeters = Math.round((params.radiusKm || 10) * 1000);
      q.append('radius_m', String(Math.min(Math.max(radiusMeters, 500), 50000)));
      if (params.medicineId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.medicineId)) {
        q.append('medicineId', params.medicineId);
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await apiClient.get<any>(`/pharmacies/nearby?${q.toString()}`);
      if (Array.isArray(res?.pharmacies)) {
        return res as NearbyResponse;
      }

      const pharmacies: Pharmacy[] = Array.isArray(res?.items)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ? res.items.map((p: any) => ({
            id: p.id,
            name: p.name,
            address: [p.addressLine, p.district, p.state].filter(Boolean).join(', ') || 'Address verified',
            pincode: p.pincode || '',
            lat: p.lat,
            lng: p.lng,
            distanceKm: Number(((p.distanceMeters ?? 0) / 1000).toFixed(2)),
            phone: p.phone || '',
            isPmbjp: p.kind === 'JAN_AUSHADHI_KENDRA',
            isVerified: p.verifyStatus === 'VERIFIED',
            lastConfirmedAt: p.lastConfirmedAt || new Date().toISOString(),
            freshness: p.freshnessBand || 'FRESH',
            inStock: p.stockStatus === 'IN_STOCK' || p.stockStatus === 'LOW' || (!params.medicineId && p.verifyStatus === 'VERIFIED'),
            availableStock: p.quantity ?? undefined,
            pricePaise: p.pricePaise ?? undefined,
          }))
        : [];

      return { pharmacies };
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
