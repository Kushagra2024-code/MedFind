import { deterministicExplanation } from '@medifind/ai';
import { env } from '@medifind/config';
import { Prisma, prisma } from '@medifind/db';
import {
  compare,
  equivalenceKey,
  RuleContext,
  Signature,
  toSignature,
} from '@medifind/equivalence-engine';
import {
  AlternativeItem,
  AlternativesQuery,
  AlternativesResponse,
  MedicineDetail,
  PriceSource,
  ReviewStatus,
  VerifyStatus,
} from '@medifind/shared';
import { AppError } from '../../middleware/errorHandler.js';
import { medicinesService } from '../medicines/medicines.service.js';

const CLINICAL_NOTICE =
  'CLINICAL NOTICE: MediFind provides deterministic equivalence ratings based on active ingredients, exact salts, dosage forms, and pharmacist-approved rules. Tier C is never shown. Always consult your doctor or licensed pharmacist before substituting prescribed medication.';

export class EquivalenceService {
  async getAlternatives(
    referenceId: string,
    query: AlternativesQuery
  ): Promise<AlternativesResponse> {
    const reference = await medicinesService.getDetail(referenceId);

    const refSig = toSignature({
      formClass: reference.formClass,
      releaseProfile: reference.releaseProfile,
      route: reference.route,
      manufacturerId: reference.manufacturerId,
      compositions: reference.compositions.map((c) => ({
        ingredientId: c.ingredientId,
        saltFormId: c.saltFormId,
        saltUnknown: c.saltUnknown,
        strengthValue: c.strengthValue,
        strengthUnit: c.strengthUnit,
        perBasis: c.perBasis,
        expressedAs: c.expressedAs,
      })),
    });

    if ('error' in refSig) {
      throw new AppError(
        `Reference medicine has incomplete data: ${refSig.fields.join(', ')}`,
        422
      );
    }

    const ingredientIds = reference.compositions.map((c) => c.ingredientId);
    const currentRuleVersion = env.EQUIVALENCE_ENGINE_VERSION;

    const [candidateMeds, policies, saltRules] = await Promise.all([
      prisma.medicine.findMany({
        where: {
          id: { not: referenceId },
          deletedAt: null,
          compositions: {
            some: {
              ingredientId: { in: ingredientIds },
            },
          },
        },
        include: {
          dosageForm: true,
          manufacturer: true,
          compositions: {
            include: { ingredient: true, saltForm: true },
            orderBy: { ingredientId: 'asc' },
          },
          equivalenceClass: true,
        },
        take: 50,
      }),
      prisma.ingredientPolicy.findMany({
        where: { ingredientId: { in: ingredientIds }, ruleVersion: currentRuleVersion },
      }),
      prisma.saltInterchangeRule.findMany({
        where: { ingredientId: { in: ingredientIds } },
      }),
    ]);

    // Precompute candidate signatures and collect only the needed equivalence keys
    const candSignatures = new Map<string, Signature>();
    const neededKeys = new Set<string>([equivalenceKey(refSig)]);
    if (reference.equivalenceKey) neededKeys.add(reference.equivalenceKey);

    for (const cand of candidateMeds) {
      const candSig = toSignature({
        formClass: cand.dosageForm.formClass,
        releaseProfile: cand.releaseProfile,
        route: cand.route,
        manufacturerId: cand.manufacturerId,
        compositions: cand.compositions.map((c) => ({
          ingredientId: c.ingredientId,
          saltFormId: c.saltFormId,
          saltUnknown: c.saltUnknown,
          strengthValue: c.strengthValue.toString(),
          strengthUnit: c.strengthUnit,
          perBasis: c.perBasis as any,
          expressedAs: c.expressedAs as any,
        })),
      });

      if (!('error' in candSig)) {
        candSignatures.set(cand.id, candSig);
        neededKeys.add(equivalenceKey(candSig));
        if (cand.equivalenceKey) neededKeys.add(cand.equivalenceKey);
      }
    }

    const classes = await prisma.equivalenceClass.findMany({
      where: { equivalenceKey: { in: Array.from(neededKeys) } },
    });

    const policyMap = new Map(policies.map((p) => [p.ingredientId, p]));
    const saltRuleMap = new Map<string, any>();
    for (const sr of saltRules) {
      saltRuleMap.set(`${sr.ingredientId}:${sr.saltFromId}:${sr.saltToId}`, sr);
    }
    const classMap = new Map(classes.map((c) => [c.equivalenceKey, c]));

    const ctx: RuleContext = {
      version: currentRuleVersion,
      policy: (ingId) => {
        const pol = policyMap.get(ingId);
        if (!pol) return null;
        return {
          nti: pol.nti,
          neverInterchange: pol.neverInterchange,
          requireSameManufacturer: pol.requireSameManufacturer,
        };
      },
      saltRule: (ingId, from, to) => {
        const r = saltRuleMap.get(`${ingId}:${from}:${to}`);
        if (!r) return null;
        return { maxTier: r.maxTier as any, approved: true };
      },
      classFor: (key) => {
        const cls = classMap.get(key) ?? (reference.equivalenceKey ? classMap.get(reference.equivalenceKey) : undefined);
        if (!cls) return null;
        return {
          status: cls.status as any,
          ruleVersion: cls.ruleVersion,
        };
      },
    };

    // Deterministic filtering FIRST — strictly exclude Tier C before querying pricing/stock
    const eligible: Array<{
      cand: (typeof candidateMeds)[number];
      decision: ReturnType<typeof compare>;
    }> = [];

    for (const cand of candidateMeds) {
      const candSig = candSignatures.get(cand.id);
      if (!candSig) continue;

      const decision = compare(refSig, candSig, ctx);

      // SAFETY RULE #4: Tier C is NEVER shown to citizens
      if (decision.tier === 'C') continue;
      if (query.tier && decision.tier !== query.tier) continue;

      eligible.push({ cand, decision });
    }

    if (eligible.length === 0) {
      return {
        reference,
        alternatives: [],
        total: 0,
        clinicalNotice: CLINICAL_NOTICE,
      };
    }

    const eligibleIds = eligible.map((e) => e.cand.id);

    // Batch-fetch official prices & verified pharmacy inventory in 2 queries total (zero N+1)
    const [allOfficialPrices, allStoreInventories] = await Promise.all([
      prisma.officialPrice.findMany({
        where: { medicineId: { in: eligibleIds }, isCurrent: true },
        orderBy: { pricePaise: 'asc' },
      }),
      prisma.inventoryItem.findMany({
        where: {
          medicineId: { in: eligibleIds },
          status: { in: ['IN_STOCK', 'LOW'] },
          pharmacy: {
            verifyStatus: VerifyStatus.VERIFIED,
            deletedAt: null,
          },
        },
        orderBy: { pricePaise: 'asc' },
      }),
    ]);

    // Optional PostGIS radius filter for verified stock counts when coordinates are supplied
    let nearbyCountMap: Map<string, number> | null = null;
    if (query.lat !== undefined && query.lng !== undefined) {
      const radiusMeters = query.radius_m ?? 5000;
      const spatialCounts = await prisma.$queryRaw<Array<{ medicine_id: string; cnt: bigint }>>`
        SELECT i.medicine_id, COUNT(*)::bigint AS cnt
        FROM inventory_items i
        JOIN pharmacies p ON p.id = i.pharmacy_id
        WHERE i.medicine_id = ANY(${eligibleIds}::uuid[])
          AND i.status IN ('IN_STOCK', 'LOW')
          AND p.verify_status = 'VERIFIED'
          AND p.deleted_at IS NULL
          AND p.location IS NOT NULL
          AND ST_DWithin(
            p.location,
            ST_SetSRID(ST_MakePoint(${query.lng}, ${query.lat}), 4326)::geography,
            ${radiusMeters}
          )
        GROUP BY i.medicine_id
      `;
      nearbyCountMap = new Map(spatialCounts.map((r) => [r.medicine_id, Number(r.cnt)]));
    }

    const officialPriceMap = new Map<string, (typeof allOfficialPrices)[number]>();
    for (const op of allOfficialPrices) {
      if (!officialPriceMap.has(op.medicineId)) {
        officialPriceMap.set(op.medicineId, op);
      }
    }

    const lowestStorePriceMap = new Map<string, number>();
    const totalStockCountMap = new Map<string, number>();
    for (const inv of allStoreInventories) {
      totalStockCountMap.set(inv.medicineId, (totalStockCountMap.get(inv.medicineId) ?? 0) + 1);
      if (inv.pricePaise !== null && !lowestStorePriceMap.has(inv.medicineId)) {
        lowestStorePriceMap.set(inv.medicineId, inv.pricePaise);
      }
    }

    const alternatives: AlternativeItem[] = [];

    for (const { cand, decision } of eligible) {
      const officialPrice = officialPriceMap.get(cand.id);
      const lowestStorePrice = lowestStorePriceMap.get(cand.id);
      const inStockCount = nearbyCountMap
        ? (nearbyCountMap.get(cand.id) ?? 0)
        : (totalStockCountMap.get(cand.id) ?? 0);

      if (query.inStockOnly && inStockCount === 0) {
        continue;
      }

      let bestPricePaise: number | null = cand.mrpPaise ?? null;
      let bestPriceSource: any = cand.mrpPaise ? PriceSource.MRP_PUBLISHED : null;

      if (officialPrice && (!bestPricePaise || officialPrice.pricePaise < bestPricePaise)) {
        bestPricePaise = officialPrice.pricePaise;
        bestPriceSource = officialPrice.priceKind;
      }

      if (lowestStorePrice !== undefined && (!bestPricePaise || lowestStorePrice < bestPricePaise)) {
        bestPricePaise = lowestStorePrice;
        bestPriceSource = 'STORE_REPORTED';
      }

      let savingsPaise: number | null = null;
      let savingsPercentage: number | null = null;

      if (reference.mrpPaise && bestPricePaise && reference.mrpPaise > bestPricePaise) {
        savingsPaise = reference.mrpPaise - bestPricePaise;
        savingsPercentage = Math.round((savingsPaise / reference.mrpPaise) * 100);
      }

      const candDetail: MedicineDetail = {
        id: cand.id,
        brandName: cand.brandName,
        isGeneric: cand.isGeneric,
        manufacturerId: cand.manufacturerId,
        manufacturerName: cand.manufacturer?.name ?? null,
        dosageFormId: cand.dosageFormId,
        dosageFormName: cand.dosageForm.name,
        formClass: cand.dosageForm.formClass,
        releaseProfile: cand.releaseProfile as any,
        route: cand.route as any,
        packSize: cand.packSize,
        packUnit: cand.packUnit,
        mrpPaise: cand.mrpPaise,
        pmbjpDrugCode: cand.pmbjpDrugCode,
        equivalenceKey: cand.equivalenceKey,
        classId: cand.classId,
        dataStatus: cand.dataStatus as any,
        compositions: cand.compositions.map((c) => ({
          ingredientId: c.ingredientId,
          ingredientName: c.ingredient.innName,
          saltFormId: c.saltFormId,
          saltName: c.saltForm?.name ?? null,
          saltUnknown: c.saltUnknown,
          strengthValue: c.strengthValue.toString(),
          strengthUnit: c.strengthUnit,
          perBasis: c.perBasis as any,
          expressedAs: c.expressedAs as any,
        })),
      };

      if (decision.tier !== 'A' && decision.tier !== 'B') {
        continue;
      }

      const explanation = deterministicExplanation({
        referenceName: reference.brandName,
        candidateName: cand.brandName,
        tier: decision.tier,
        reasons: decision.reasons,
        ingredients: cand.compositions.map((c) => ({
          name: c.ingredient.innName,
          strength: c.strengthValue.toString(),
          unit: c.strengthUnit,
        })),
        referencePricePaise: reference.mrpPaise,
        candidatePricePaise: bestPricePaise,
        savingsPaise,
        savingsPercentage,
        isGeneric: cand.isGeneric,
      });

      alternatives.push({
        medicine: candDetail,
        tier: decision.tier,
        reasons: decision.reasons,
        ruleVersion: decision.ruleVersion,
        isClassApproved: cand.equivalenceClass?.status === ReviewStatus.APPROVED,
        bestPricePaise,
        bestPriceSource,
        savingsPaise,
        savingsPercentage,
        inStockPharmaciesCount: inStockCount,
        explanation,
      });
    }

    alternatives.sort((a, b) => {
      if (a.tier !== b.tier) {
        return a.tier === 'A' ? -1 : 1;
      }
      return (b.savingsPaise ?? 0) - (a.savingsPaise ?? 0);
    });

    return {
      reference,
      alternatives,
      total: alternatives.length,
      clinicalNotice: CLINICAL_NOTICE,
    };
  }
}

export const equivalenceService = new EquivalenceService();
