import { generatePlainLanguageExplanation } from '@medifind/ai';
import { prisma } from '@medifind/db';
import {
  compare,
  RuleContext,
  toSignature,
} from '@medifind/equivalence-engine';
import {
  AlternativeItem,
  AlternativesQuery,
  AlternativesResponse,
  EquivTier,
  MedicineDetail,
  PriceSource,
  ReviewStatus,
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

    // Load active ingredient IDs
    const ingredientIds = reference.compositions.map((c) => c.ingredientId);

    // Find candidate medicines sharing at least one active ingredient
    const candidateMeds = await prisma.medicine.findMany({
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
    });

    // Build Rule Context
    const currentRuleVersion = 1;
    const policies = await prisma.ingredientPolicy.findMany({
      where: { ingredientId: { in: ingredientIds }, ruleVersion: currentRuleVersion },
    });
    const policyMap = new Map(policies.map((p) => [p.ingredientId, p]));

    const saltRules = await prisma.saltInterchangeRule.findMany({
      where: { ingredientId: { in: ingredientIds } },
    });
    const saltRuleMap = new Map<string, any>();
    for (const sr of saltRules) {
      saltRuleMap.set(`${sr.ingredientId}:${sr.saltFromId}:${sr.saltToId}`, sr);
    }

    const classes = await prisma.equivalenceClass.findMany();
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
        const cls = classMap.get(key);
        if (!cls) return null;
        return {
          status: cls.status as any,
          ruleVersion: cls.ruleVersion,
        };
      },
    };

    const alternatives: AlternativeItem[] = [];

    for (const cand of candidateMeds) {
      const candSig = toSignature({
        formClass: cand.dosageForm.formClass,
        releaseProfile: cand.releaseProfile,
        route: cand.route,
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

      if ('error' in candSig) {
        // Candidate missing critical data -> blocked
        continue;
      }

      const decision = compare(refSig, candSig, ctx);

      // SAFETY RULE #4: Tier C is NEVER shown to citizens
      if (decision.tier === 'C') {
        continue;
      }

      if (query.tier && decision.tier !== query.tier) {
        continue;
      }

      // Check prices for candidate
      const officialPrice = await prisma.officialPrice.findFirst({
        where: { medicineId: cand.id, isCurrent: true },
        orderBy: { pricePaise: 'asc' },
      });

      const storePrices = await prisma.inventoryItem.findMany({
        where: {
          medicineId: cand.id,
          status: { in: ['IN_STOCK', 'LOW'] },
          pricePaise: { not: null },
        },
        orderBy: { pricePaise: 'asc' },
        take: 1,
      });

      let bestPricePaise: number | null = cand.mrpPaise ?? null;
      let bestPriceSource: any = cand.mrpPaise ? PriceSource.MRP_PUBLISHED : null;

      if (officialPrice && (!bestPricePaise || officialPrice.pricePaise < bestPricePaise)) {
        bestPricePaise = officialPrice.pricePaise;
        bestPriceSource = officialPrice.priceKind;
      }

      if (
        storePrices.length > 0 &&
        storePrices[0].pricePaise &&
        (!bestPricePaise || storePrices[0].pricePaise < bestPricePaise)
      ) {
        bestPricePaise = storePrices[0].pricePaise;
        bestPriceSource = 'STORE_REPORTED';
      }

      let savingsPaise: number | null = null;
      let savingsPercentage: number | null = null;

      if (reference.mrpPaise && bestPricePaise && reference.mrpPaise > bestPricePaise) {
        savingsPaise = reference.mrpPaise - bestPricePaise;
        savingsPercentage = Math.round((savingsPaise / reference.mrpPaise) * 100);
      }

      const inStockCount = await prisma.inventoryItem.count({
        where: { medicineId: cand.id, status: { in: ['IN_STOCK', 'LOW'] } },
      });

      if (query.inStockOnly && inStockCount === 0) {
        continue;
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

      const explanation = await generatePlainLanguageExplanation({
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
        tier: decision.tier as 'A' | 'B',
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

    // Sort alternatives: Tier A first, then highest savings, then generic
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
