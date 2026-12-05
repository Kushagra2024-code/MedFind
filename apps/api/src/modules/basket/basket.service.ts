import { prisma } from '@medifind/db';
import {
  BasketOptimizedLineItem,
  BasketOptimizeRequestDto,
  BasketOptimizeResponse,
  BasketPharmacyStop,
  computeFreshnessBand,
  MedicineDetail,
  PharmacyKind,
  StockStatus,
  VerifyStatus,
} from '@medifind/shared';
import { equivalenceService } from '../equivalence/equivalence.service.js';
import { solveBasketOptimization, SolverCandidateQuote } from './basket.solver.js';

interface NearbyPharmacyPostgisRow {
  id: string;
  name: string;
  kind: string;
  address_line: string | null;
  pincode: string | null;
  phone: string | null;
  distance_meters: number;
  verify_status: string;
}

interface CandidateProfile {
  medicine: MedicineDetail;
  tier: 'EXACT' | 'A' | 'B';
  reasons: string[];
  catalogBestPricePaise: number;
  packsRequired: number;
}

const CLINICAL_NOTICE =
  'CLINICAL NOTICE: MediFind optimizes medicine baskets only across exact matches and pharmacist-validated Tier A / Tier B alternatives. Tier C is strictly excluded. Never alter prescribed therapy without consulting your doctor or licensed pharmacist.';

function formatGenericLabel(med: MedicineDetail): string {
  if (!med.compositions || med.compositions.length === 0) {
    return med.brandName;
  }
  return med.compositions
    .map((c) => `${c.ingredientName} ${c.strengthValue}${c.strengthUnit}`)
    .join(' + ');
}

function computePacks(monthlyUnits: number, packSize: number | null): number {
  const safePackSize = packSize && packSize > 0 ? packSize : 10;
  return Math.max(1, Math.ceil(monthlyUnits / safePackSize));
}

export class BasketService {
  async optimizeBasket(dto: BasketOptimizeRequestDto): Promise<BasketOptimizeResponse> {
    // 1. Resolve each prescribed medicine + its clinically eligible alternatives (Tier C never included)
    const itemContexts: Array<{
      monthlyUnits: number;
      reference: MedicineDetail;
      prescribedPackSize: number;
      prescribedPacksRequired: number;
      baselineMonthlyPaise: number;
      candidates: CandidateProfile[];
    }> = [];

    const allCandidateIds = new Set<string>();

    for (const item of dto.items) {
      const altResult = await equivalenceService.getAlternatives(item.medicineId, {
        inStockOnly: false,
        radius_m: dto.radius_m,
      });
      const ref = altResult.reference;
      const prescribedPackSize = ref.packSize && ref.packSize > 0 ? ref.packSize : 10;
      const prescribedPacksRequired = computePacks(item.monthlyUnits, prescribedPackSize);
      const baselineUnitPrice = ref.mrpPaise ?? 0;
      const baselineMonthlyPaise = prescribedPacksRequired * baselineUnitPrice;

      // Also check official prices on the reference medicine itself
      const refOfficialPrice = await prisma.officialPrice.findFirst({
        where: { medicineId: ref.id, isCurrent: true },
        orderBy: { pricePaise: 'asc' },
      });
      const refBestCatalog =
        refOfficialPrice && (!ref.mrpPaise || refOfficialPrice.pricePaise < ref.mrpPaise)
          ? refOfficialPrice.pricePaise
          : (ref.mrpPaise ?? 0);

      const candidates: CandidateProfile[] = [
        {
          medicine: ref,
          tier: 'EXACT',
          reasons: ['EXACT_MATCH'],
          catalogBestPricePaise: refBestCatalog,
          packsRequired: prescribedPacksRequired,
        },
      ];
      allCandidateIds.add(ref.id);

      for (const alt of altResult.alternatives) {
        if (alt.tier !== 'A' && alt.tier !== 'B') continue;
        if (!item.allowTierB && alt.tier === 'B') continue;

        const candPackSize =
          alt.medicine.packSize && alt.medicine.packSize > 0 ? alt.medicine.packSize : 10;
        const candPacksRequired = computePacks(item.monthlyUnits, candPackSize);
        const candBestCatalog = alt.bestPricePaise ?? alt.medicine.mrpPaise ?? 0;

        candidates.push({
          medicine: alt.medicine,
          tier: alt.tier,
          reasons: alt.reasons,
          catalogBestPricePaise: candBestCatalog,
          packsRequired: candPacksRequired,
        });
        allCandidateIds.add(alt.medicine.id);
      }

      itemContexts.push({
        monthlyUnits: item.monthlyUnits,
        reference: ref,
        prescribedPackSize,
        prescribedPacksRequired,
        baselineMonthlyPaise,
        candidates,
      });
    }

    // 2. Query nearby pharmacies using PostGIS ST_DWithin & ST_Distance
    const verifyFilter = dto.verifiedOnly ? `AND p.verify_status = 'VERIFIED'` : '';
    const nearbyPharmacies = await prisma.$queryRawUnsafe<NearbyPharmacyPostgisRow[]>(
      `
      SELECT
        p.id,
        p.name,
        p.kind::text AS kind,
        p.address_line,
        p.pincode,
        p.phone,
        ROUND(ST_Distance(p.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography))::integer AS distance_meters,
        p.verify_status::text AS verify_status
      FROM pharmacies p
      WHERE p.deleted_at IS NULL
        AND p.location IS NOT NULL
        ${verifyFilter}
        AND ST_DWithin(
          p.location,
          ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
          $3
        )
      ORDER BY distance_meters ASC
      LIMIT 50
      `,
      dto.lng,
      dto.lat,
      dto.radius_m
    );

    const pharmacyMap = new Map<string, NearbyPharmacyPostgisRow>(
      nearbyPharmacies.map((p) => [p.id, p])
    );

    // 3. Load live inventory items across nearby pharmacies for all eligible candidates
    const inventoryRows =
      nearbyPharmacies.length > 0 && allCandidateIds.size > 0
        ? await prisma.inventoryItem.findMany({
            where: {
              pharmacyId: { in: nearbyPharmacies.map((p) => p.id) },
              medicineId: { in: Array.from(allCandidateIds) },
              status: { in: ['IN_STOCK', 'LOW'] },
            },
          })
        : [];

    // Index inventory by medicineId -> InventoryItem[]
    const invByMedicine = new Map<string, typeof inventoryRows>();
    for (const row of inventoryRows) {
      const list = invByMedicine.get(row.medicineId) || [];
      list.push(row);
      invByMedicine.set(row.medicineId, list);
    }

    // Track exact freshness timestamp per (pharmacyId, medicineId)
    const invMetaMap = new Map<string, (typeof inventoryRows)[number]>();
    for (const row of inventoryRows) {
      invMetaMap.set(`${row.pharmacyId}:${row.medicineId}`, row);
    }

    // 4. Build candidate quotes matrix for the optimization solver
    const quotesByItem: SolverCandidateQuote[][] = itemContexts.map((ctx) => {
      const quotes: SolverCandidateQuote[] = [];
      for (const cand of ctx.candidates) {
        const stockRows = invByMedicine.get(cand.medicine.id) || [];
        for (const stock of stockRows) {
          const pharm = pharmacyMap.get(stock.pharmacyId);
          if (!pharm) continue;

          const unitPackPrice = stock.pricePaise ?? cand.catalogBestPricePaise;
          if (unitPackPrice <= 0) continue;

          quotes.push({
            medicineId: cand.medicine.id,
            brandName: cand.medicine.brandName,
            genericLabel: formatGenericLabel(cand.medicine),
            isPmbjp: Boolean(cand.medicine.pmbjpDrugCode),
            isGeneric: cand.medicine.isGeneric,
            equivalenceTier: cand.tier,
            reasons: cand.reasons,
            packSize:
              cand.medicine.packSize && cand.medicine.packSize > 0
                ? cand.medicine.packSize
                : 10,
            packsRequired: cand.packsRequired,
            unitPackPricePaise: unitPackPrice,
            totalCostPaise: cand.packsRequired * unitPackPrice,
            pharmacyId: pharm.id,
            pharmacyName: pharm.name,
            distanceMeters: pharm.distance_meters,
            stockStatus: stock.status,
          });
        }
      }
      return quotes;
    });

    const solved = solveBasketOptimization(itemContexts.length, quotesByItem, dto.mode);

    // 5. Assemble itemized lines, pharmacy stops, and catalog fallbacks
    const lineItems: BasketOptimizedLineItem[] = [];
    const unstockedItems: BasketOptimizedLineItem[] = [];
    const stopsMap = new Map<string, BasketPharmacyStop>();

    let baselineMonthlyPaise = 0;
    let optimizedInStockMonthlyPaise = 0;
    let catalogBestMonthlyPaise = 0;
    let coveredItemsCount = 0;
    let hasTierBSwaps = false;

    for (let i = 0; i < itemContexts.length; i++) {
      const ctx = itemContexts[i];
      baselineMonthlyPaise += ctx.baselineMonthlyPaise;

      // Best theoretical catalog price among eligible candidates
      let bestCatalogCand = ctx.candidates[0];
      let bestCatalogTotal = bestCatalogCand.packsRequired * bestCatalogCand.catalogBestPricePaise;
      for (const cand of ctx.candidates) {
        const total = cand.packsRequired * cand.catalogBestPricePaise;
        if (total > 0 && (bestCatalogTotal === 0 || total < bestCatalogTotal)) {
          bestCatalogCand = cand;
          bestCatalogTotal = total;
        }
      }
      catalogBestMonthlyPaise += bestCatalogTotal;

      const assigned = solved.assignments.get(i);
      if (assigned) {
        coveredItemsCount++;
        optimizedInStockMonthlyPaise += assigned.totalCostPaise;
        if (assigned.equivalenceTier === 'B') hasTierBSwaps = true;

        const invRow = invMetaMap.get(`${assigned.pharmacyId}:${assigned.medicineId}`);
        const pharmMeta = pharmacyMap.get(assigned.pharmacyId)!;
        const savingsPaise = Math.max(0, ctx.baselineMonthlyPaise - assigned.totalCostPaise);
        const savingsPct =
          ctx.baselineMonthlyPaise > 0
            ? Math.round((savingsPaise / ctx.baselineMonthlyPaise) * 100)
            : 0;

        const line: BasketOptimizedLineItem = {
          prescribedMedicineId: ctx.reference.id,
          prescribedBrandName: ctx.reference.brandName,
          prescribedMrpPaise: ctx.reference.mrpPaise ?? 0,
          prescribedPackSize: ctx.prescribedPackSize,
          monthlyUnits: ctx.monthlyUnits,
          prescribedPacksRequired: ctx.prescribedPacksRequired,
          baselineMonthlyPaise: ctx.baselineMonthlyPaise,
          status: 'IN_STOCK_OPTIMIZED',
          recommendedMedicineId: assigned.medicineId,
          recommendedBrandName: assigned.brandName,
          recommendedGenericLabel: assigned.genericLabel,
          recommendedIsPmbjp: assigned.isPmbjp,
          recommendedIsGeneric: assigned.isGeneric,
          equivalenceTier: assigned.equivalenceTier,
          requiresPharmacistConfirmation: assigned.equivalenceTier === 'B',
          reasons: assigned.reasons,
          recommendedPackSize: assigned.packSize,
          recommendedPacksRequired: assigned.packsRequired,
          unitPackPricePaise: assigned.unitPackPricePaise,
          optimizedMonthlyPaise: assigned.totalCostPaise,
          monthlySavingsPaise: savingsPaise,
          savingsPercentage: savingsPct,
          pharmacyId: pharmMeta.id,
          pharmacyName: pharmMeta.name,
          pharmacyKind: pharmMeta.kind as PharmacyKind,
          distanceMeters: pharmMeta.distance_meters,
          stockStatus: (invRow?.status as StockStatus) || StockStatus.IN_STOCK,
          freshnessBand: computeFreshnessBand(invRow?.lastConfirmedAt),
        };

        lineItems.push(line);

        const existingStop = stopsMap.get(pharmMeta.id);
        if (existingStop) {
          existingStop.items.push(line);
          existingStop.itemsCount++;
          existingStop.subtotalPaise += line.optimizedMonthlyPaise;
        } else {
          stopsMap.set(pharmMeta.id, {
            pharmacyId: pharmMeta.id,
            pharmacyName: pharmMeta.name,
            kind: pharmMeta.kind as PharmacyKind,
            addressLine: pharmMeta.address_line,
            pincode: pharmMeta.pincode,
            phone: pharmMeta.phone,
            distanceMeters: pharmMeta.distance_meters,
            verifyStatus: pharmMeta.verify_status as VerifyStatus,
            itemsCount: 1,
            subtotalPaise: line.optimizedMonthlyPaise,
            items: [line],
          });
        }
      } else {
        // Not currently in stock at nearby pharmacies — provide catalog recommendation
        optimizedInStockMonthlyPaise += bestCatalogTotal;
        if (bestCatalogCand.tier === 'B') hasTierBSwaps = true;
        const savingsPaise = Math.max(0, ctx.baselineMonthlyPaise - bestCatalogTotal);
        const savingsPct =
          ctx.baselineMonthlyPaise > 0
            ? Math.round((savingsPaise / ctx.baselineMonthlyPaise) * 100)
            : 0;

        const line: BasketOptimizedLineItem = {
          prescribedMedicineId: ctx.reference.id,
          prescribedBrandName: ctx.reference.brandName,
          prescribedMrpPaise: ctx.reference.mrpPaise ?? 0,
          prescribedPackSize: ctx.prescribedPackSize,
          monthlyUnits: ctx.monthlyUnits,
          prescribedPacksRequired: ctx.prescribedPacksRequired,
          baselineMonthlyPaise: ctx.baselineMonthlyPaise,
          status: 'CATALOG_ONLY',
          recommendedMedicineId: bestCatalogCand.medicine.id,
          recommendedBrandName: bestCatalogCand.medicine.brandName,
          recommendedGenericLabel: formatGenericLabel(bestCatalogCand.medicine),
          recommendedIsPmbjp: Boolean(bestCatalogCand.medicine.pmbjpDrugCode),
          recommendedIsGeneric: bestCatalogCand.medicine.isGeneric,
          equivalenceTier: bestCatalogCand.tier,
          requiresPharmacistConfirmation: bestCatalogCand.tier === 'B',
          reasons: bestCatalogCand.reasons,
          recommendedPackSize:
            bestCatalogCand.medicine.packSize && bestCatalogCand.medicine.packSize > 0
              ? bestCatalogCand.medicine.packSize
              : 10,
          recommendedPacksRequired: bestCatalogCand.packsRequired,
          unitPackPricePaise: bestCatalogCand.catalogBestPricePaise,
          optimizedMonthlyPaise: bestCatalogTotal,
          monthlySavingsPaise: savingsPaise,
          savingsPercentage: savingsPct,
          pharmacyId: null,
          pharmacyName: null,
          pharmacyKind: null,
          distanceMeters: null,
          stockStatus: null,
          freshnessBand: null,
        };

        lineItems.push(line);
        unstockedItems.push(line);
      }
    }

    const pharmacyStops = Array.from(stopsMap.values()).sort(
      (a, b) => a.distanceMeters - b.distanceMeters
    );
    const monthlySavingsPaise = Math.max(0, baselineMonthlyPaise - optimizedInStockMonthlyPaise);
    const annualSavingsPaise = monthlySavingsPaise * 12;
    const savingsPercentage =
      baselineMonthlyPaise > 0
        ? Math.round((monthlySavingsPaise / baselineMonthlyPaise) * 100)
        : 0;

    return {
      mode: dto.mode,
      summary: {
        baselineMonthlyPaise,
        optimizedInStockMonthlyPaise,
        catalogBestMonthlyPaise,
        monthlySavingsPaise,
        annualSavingsPaise,
        savingsPercentage,
        coveredItemsCount,
        totalItemsCount: itemContexts.length,
        stopsCount: pharmacyStops.length,
        hasTierBSwaps,
      },
      pharmacyStops,
      lineItems,
      unstockedItems,
      clinicalNotice: CLINICAL_NOTICE,
    };
  }
}

export const basketService = new BasketService();
