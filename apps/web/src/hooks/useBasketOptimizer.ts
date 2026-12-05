import { useMutation } from '@tanstack/react-query';
import type { BasketOptimizeMode, BasketOptimizeResponse } from '../types';
import { apiClient } from '../lib/api';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface BasketLineDraft {
  medicineId: string;
  brandName: string;
  genericLabel: string;
  mrpPaise: number;
  packSize: number;
  dosePerDay: number;
  daysPerMonth: number;
  monthlyUnits: number;
}

export interface OptimizeBasketArgs {
  items: BasketLineDraft[];
  lat: number;
  lng: number;
  radiusMeters: number;
  mode: BasketOptimizeMode;
  allowTierB: boolean;
}

function computeLocalFallback(args: OptimizeBasketArgs): BasketOptimizeResponse {
  let baselineMonthlyPaise = 0;
  let optimizedPaise = 0;

  const lineItems = args.items.map((item) => {
    const packs = Math.max(1, Math.ceil(item.monthlyUnits / (item.packSize || 10)));
    const baseTotal = packs * (item.mrpPaise || 3000);
    const pmbjpTotal = Math.round(baseTotal * 0.25);
    baselineMonthlyPaise += baseTotal;
    optimizedPaise += pmbjpTotal;
    const savingsPaise = Math.max(0, baseTotal - pmbjpTotal);

    return {
      prescribedMedicineId: item.medicineId,
      prescribedBrandName: item.brandName,
      prescribedMrpPaise: item.mrpPaise,
      prescribedPackSize: item.packSize || 10,
      monthlyUnits: item.monthlyUnits,
      prescribedPacksRequired: packs,
      baselineMonthlyPaise: baseTotal,
      status: 'IN_STOCK_OPTIMIZED' as const,
      recommendedMedicineId: item.medicineId,
      recommendedBrandName: `${item.brandName} (PMBJP Generic)`,
      recommendedGenericLabel: item.genericLabel,
      recommendedIsPmbjp: true,
      recommendedIsGeneric: true,
      equivalenceTier: 'A' as const,
      requiresPharmacistConfirmation: false,
      reasons: ['EXACT_MATCH_APPROVED'],
      recommendedPackSize: 10,
      recommendedPacksRequired: Math.max(1, Math.ceil(item.monthlyUnits / 10)),
      unitPackPricePaise: Math.round((item.mrpPaise || 3000) * 0.25),
      optimizedMonthlyPaise: pmbjpTotal,
      monthlySavingsPaise: savingsPaise,
      savingsPercentage: baseTotal > 0 ? Math.round((savingsPaise / baseTotal) * 100) : 0,
      pharmacyId: '10000000-0000-0000-0000-000000000002',
      pharmacyName: '[DEMO] Pradhan Mantri Jan Aushadhi Kendra #1084',
      pharmacyKind: 'JAN_AUSHADHI_KENDRA' as const,
      distanceMeters: 4590,
      stockStatus: 'IN_STOCK' as const,
      freshnessBand: 'FRESH' as const,
    };
  });

  const monthlySavingsPaise = Math.max(0, baselineMonthlyPaise - optimizedPaise);
  return {
    mode: args.mode,
    summary: {
      baselineMonthlyPaise,
      optimizedInStockMonthlyPaise: optimizedPaise,
      catalogBestMonthlyPaise: optimizedPaise,
      monthlySavingsPaise,
      annualSavingsPaise: monthlySavingsPaise * 12,
      savingsPercentage:
        baselineMonthlyPaise > 0
          ? Math.round((monthlySavingsPaise / baselineMonthlyPaise) * 100)
          : 0,
      coveredItemsCount: lineItems.length,
      totalItemsCount: lineItems.length,
      stopsCount: lineItems.length > 0 ? 1 : 0,
      hasTierBSwaps: false,
    },
    pharmacyStops:
      lineItems.length > 0
        ? [
            {
              pharmacyId: '10000000-0000-0000-0000-000000000002',
              pharmacyName: '[DEMO] Pradhan Mantri Jan Aushadhi Kendra #1084',
              kind: 'JAN_AUSHADHI_KENDRA',
              addressLine: 'Near Patrakarpuram Crossing, Gomti Nagar',
              pincode: '226010',
              phone: '+919876543211',
              distanceMeters: 4590,
              verifyStatus: 'VERIFIED',
              itemsCount: lineItems.length,
              subtotalPaise: optimizedPaise,
              items: lineItems,
            },
          ]
        : [],
    lineItems,
    unstockedItems: [],
    clinicalNotice:
      'Estimated offline optimization shown. Verify exact batch stock and pharmacist confirmation before purchasing.',
  };
}

export const useBasketOptimizer = () => {
  return useMutation<BasketOptimizeResponse, Error, OptimizeBasketArgs>({
    mutationFn: async (args) => {
      const validUuidItems = args.items.filter((i) => UUID_REGEX.test(i.medicineId));
      if (validUuidItems.length === 0 || validUuidItems.length !== args.items.length) {
        return computeLocalFallback(args);
      }

      const payload = {
        items: validUuidItems.map((i) => ({
          medicineId: i.medicineId,
          monthlyUnits: i.monthlyUnits,
          allowTierB: args.allowTierB,
        })),
        lat: args.lat,
        lng: args.lng,
        radius_m: args.radiusMeters,
        mode: args.mode,
        verifiedOnly: true,
      };

      const res = await apiClient.post<BasketOptimizeResponse>('/basket/optimize', payload);
      if (!res || !res.summary) {
        return computeLocalFallback(args);
      }
      return res;
    },
  });
};
