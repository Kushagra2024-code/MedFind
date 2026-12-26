import { prisma } from '@medifind/db';
import {
  compare,
  equivalenceKey,
  RuleContext,
  toSignature,
} from '@medifind/equivalence-engine';

export interface RecomputeJobData {
  ingredientIds: number[];
  ruleVersion?: number;
}

export async function equivalenceRecomputeHandler(job: {
  data: RecomputeJobData;
}): Promise<void> {
  const { ingredientIds, ruleVersion = 1 } = job.data;

  // 1. Find all medicines containing affected ingredients
  const medicines = await prisma.medicine.findMany({
    where: {
      deletedAt: null,
      compositions: {
        some: {
          ingredientId: { in: ingredientIds },
        },
      },
    },
    include: {
      dosageForm: true,
      compositions: {
        include: { ingredient: true, saltForm: true },
        orderBy: { ingredientId: 'asc' },
      },
    },
  });

  if (medicines.length === 0) return;

  // 2. Compute canonical signatures and update equivalence keys
  const validSignatures: Map<string, any> = new Map();

  for (const med of medicines) {
    const sig = toSignature({
      formClass: med.dosageForm.formClass,
      releaseProfile: med.releaseProfile,
      route: med.route,
      manufacturerId: med.manufacturerId,
      compositions: med.compositions.map((c) => ({
        ingredientId: c.ingredientId,
        saltFormId: c.saltFormId,
        saltUnknown: c.saltUnknown,
        strengthValue: c.strengthValue.toString(),
        strengthUnit: c.strengthUnit,
        perBasis: c.perBasis as any,
        expressedAs: c.expressedAs as any,
      })),
    });

    if (!('error' in sig)) {
      const eqKey = equivalenceKey(sig);
      validSignatures.set(med.id, { sig, eqKey, med });

      // Ensure equivalence class exists
      const eqClass = await prisma.equivalenceClass.upsert({
        where: { equivalenceKey: eqKey },
        update: {},
        create: {
          equivalenceKey: eqKey,
          status: 'PENDING',
          ruleVersion,
        },
      });

      // Update medicine equivalence key and classId
      await prisma.medicine.update({
        where: { id: med.id },
        data: {
          equivalenceKey: eqKey,
          classId: eqClass.id,
        },
      });

      // Create review task for class if pending
      if (eqClass.status === 'PENDING') {
        const existingTask = await prisma.reviewTask.findFirst({
          where: { refId: eqClass.id, kind: 'CLASS_APPROVAL', status: 'PENDING' },
        });
        if (!existingTask) {
          await prisma.reviewTask.create({
            data: {
              kind: 'CLASS_APPROVAL',
              refId: eqClass.id,
              status: 'PENDING',
              decisionNote: `Auto-generated review task for equivalence class ${eqKey.slice(0, 8)}`,
            },
          });
        }
      }
    }
  }

  // 3. Build RuleContext for pairwise comparison
  const policies = await prisma.ingredientPolicy.findMany({
    where: { ingredientId: { in: ingredientIds }, ruleVersion },
  });
  const policyMap = new Map(policies.map((p) => [p.ingredientId, p]));

  const saltRules = await prisma.saltInterchangeRule.findMany({
    where: { ingredientId: { in: ingredientIds } },
  });
  const saltRuleMap = new Map<string, (typeof saltRules)[number]>();
  for (const sr of saltRules) {
    saltRuleMap.set(`${sr.ingredientId}:${sr.saltFromId}:${sr.saltToId}`, sr);
  }

  const neededKeys = Array.from(new Set(Array.from(validSignatures.values()).map((v) => v.eqKey)));
  const relevantClasses =
    neededKeys.length > 0
      ? await prisma.equivalenceClass.findMany({
          where: { equivalenceKey: { in: neededKeys } },
        })
      : [];
  const classMap = new Map(relevantClasses.map((c) => [c.equivalenceKey, c]));

  const ctx: RuleContext = {
    version: ruleVersion,
    policy: (id) => {
      const pol = policyMap.get(id);
      if (!pol) return null;
      return {
        nti: pol.nti,
        neverInterchange: pol.neverInterchange,
        requireSameManufacturer: pol.requireSameManufacturer,
      };
    },
    saltRule: (id, from, to) => {
      const r = saltRuleMap.get(`${id}:${from}:${to}`);
      if (!r) return null;
      return {
        maxTier: r.maxTier as any,
        approved: Boolean(r.approvedBy),
      };
    },
    classFor: (k) => {
      const cls = classMap.get(k);
      if (!cls) return null;
      return {
        status: cls.status as any,
        ruleVersion: cls.ruleVersion,
      };
    },
  };

  // 4. Pairwise evaluation for Tier B edges
  const medIds = Array.from(validSignatures.keys());
  for (let i = 0; i < medIds.length; i++) {
    for (let j = i + 1; j < medIds.length; j++) {
      const entryA = validSignatures.get(medIds[i]);
      const entryB = validSignatures.get(medIds[j]);

      // If they belong to different classes, test for Tier B edge
      if (entryA.eqKey !== entryB.eqKey) {
        const decisionAB = compare(entryA.sig, entryB.sig, ctx);

        if (decisionAB.tier === 'B') {
          // Store bidirectional Tier B edges in alternative_mappings
          await prisma.alternativeMapping.upsert({
            where: {
              sourceId_targetId: {
                sourceId: entryA.med.id,
                targetId: entryB.med.id,
              },
            },
            update: {
              tier: 'B',
              reasonCodes: decisionAB.reasons,
              ruleVersion,
            },
            create: {
              sourceId: entryA.med.id,
              targetId: entryB.med.id,
              tier: 'B',
              reasonCodes: decisionAB.reasons,
              ruleVersion,
              status: 'PENDING',
            },
          });

          await prisma.alternativeMapping.upsert({
            where: {
              sourceId_targetId: {
                sourceId: entryB.med.id,
                targetId: entryA.med.id,
              },
            },
            update: {
              tier: 'B',
              reasonCodes: decisionAB.reasons,
              ruleVersion,
            },
            create: {
              sourceId: entryB.med.id,
              targetId: entryA.med.id,
              tier: 'B',
              reasonCodes: decisionAB.reasons,
              ruleVersion,
              status: 'PENDING',
            },
          });
        }
      }
    }
  }
}
