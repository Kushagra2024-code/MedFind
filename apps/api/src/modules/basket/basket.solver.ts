import { BasketOptimizeMode } from '@medifind/shared';

export interface SolverCandidateQuote {
  medicineId: string;
  brandName: string;
  genericLabel: string;
  isPmbjp: boolean;
  isGeneric: boolean;
  equivalenceTier: 'EXACT' | 'A' | 'B';
  reasons: string[];
  packSize: number;
  packsRequired: number;
  unitPackPricePaise: number;
  totalCostPaise: number;
  pharmacyId: string;
  pharmacyName: string;
  distanceMeters: number;
  stockStatus: string;
}

export interface SolverPharmacyMeta {
  pharmacyId: string;
  pharmacyName: string;
  distanceMeters: number;
}

export interface SolverResult {
  assignments: Map<number, SolverCandidateQuote>;
  selectedPharmacyIds: string[];
}

const EXTRA_STOP_PENALTY_PAISE = 2500; // ₹25 convenience penalty per extra pharmacy visit

function tierRank(tier: 'EXACT' | 'A' | 'B'): number {
  if (tier === 'EXACT') return 0;
  if (tier === 'A') return 1;
  return 2;
}

/**
 * Picks the best candidate quote for each (itemIdx, pharmacyId) pair.
 */
function buildItemPharmacyMatrix(
  itemCount: number,
  quotesByItem: SolverCandidateQuote[][]
): {
  matrix: Map<string, SolverCandidateQuote>[];
  pharmacies: SolverPharmacyMeta[];
} {
  const matrix: Map<string, SolverCandidateQuote>[] = Array.from(
    { length: itemCount },
    () => new Map<string, SolverCandidateQuote>()
  );
  const pharmacyMap = new Map<string, SolverPharmacyMeta>();

  for (let i = 0; i < itemCount; i++) {
    for (const q of quotesByItem[i] || []) {
      if (!pharmacyMap.has(q.pharmacyId)) {
        pharmacyMap.set(q.pharmacyId, {
          pharmacyId: q.pharmacyId,
          pharmacyName: q.pharmacyName,
          distanceMeters: q.distanceMeters,
        });
      }

      const existing = matrix[i].get(q.pharmacyId);
      if (
        !existing ||
        q.totalCostPaise < existing.totalCostPaise ||
        (q.totalCostPaise === existing.totalCostPaise &&
          tierRank(q.equivalenceTier) < tierRank(existing.equivalenceTier))
      ) {
        matrix[i].set(q.pharmacyId, q);
      }
    }
  }

  return { matrix, pharmacies: Array.from(pharmacyMap.values()) };
}

function evaluateSubset(
  subsetPharmacies: SolverPharmacyMeta[],
  itemCount: number,
  matrix: Map<string, SolverCandidateQuote>[]
): {
  assignments: Map<number, SolverCandidateQuote>;
  coveredCount: number;
  objectiveScore: number;
} {
  const assignments = new Map<number, SolverCandidateQuote>();
  const usedPharmacies = new Map<string, SolverPharmacyMeta>();
  let totalCostPaise = 0;
  let totalTierPenalty = 0;

  for (let i = 0; i < itemCount; i++) {
    let best: SolverCandidateQuote | null = null;
    for (const p of subsetPharmacies) {
      const q = matrix[i].get(p.pharmacyId);
      if (!q) continue;
      if (
        !best ||
        q.totalCostPaise < best.totalCostPaise ||
        (q.totalCostPaise === best.totalCostPaise &&
          (tierRank(q.equivalenceTier) < tierRank(best.equivalenceTier) ||
            (tierRank(q.equivalenceTier) === tierRank(best.equivalenceTier) &&
              q.distanceMeters < best.distanceMeters)))
      ) {
        best = q;
      }
    }

    if (best) {
      assignments.set(i, best);
      totalCostPaise += best.totalCostPaise;
      totalTierPenalty += tierRank(best.equivalenceTier);
      if (!usedPharmacies.has(best.pharmacyId)) {
        usedPharmacies.set(best.pharmacyId, {
          pharmacyId: best.pharmacyId,
          pharmacyName: best.pharmacyName,
          distanceMeters: best.distanceMeters,
        });
      }
    }
  }

  const stopsCount = usedPharmacies.size;
  let distancePenalty = 0;
  for (const p of usedPharmacies.values()) {
    distancePenalty += Math.round(p.distanceMeters / 10); // ~₹1 per 100m
  }

  const stopPenalty = stopsCount > 1 ? (stopsCount - 1) * EXTRA_STOP_PENALTY_PAISE : 0;
  const objectiveScore = totalCostPaise + stopPenalty + distancePenalty + totalTierPenalty;

  return {
    assignments,
    coveredCount: assignments.size,
    objectiveScore,
  };
}

/**
 * Pure combinatorial optimization solver for Smart Medicine Basket Optimizer.
 * Guarantees Tier C is never accepted (enforced upstream & via type `'EXACT' | 'A' | 'B'`).
 */
export function solveBasketOptimization(
  itemCount: number,
  quotesByItem: SolverCandidateQuote[][],
  mode: BasketOptimizeMode
): SolverResult {
  const { matrix, pharmacies } = buildItemPharmacyMatrix(itemCount, quotesByItem);

  if (pharmacies.length === 0) {
    return { assignments: new Map(), selectedPharmacyIds: [] };
  }

  // Maximum theoretical coverage across all available pharmacies
  let maxPossibleCover = 0;
  for (let i = 0; i < itemCount; i++) {
    if (matrix[i].size > 0) maxPossibleCover++;
  }

  if (mode === BasketOptimizeMode.MIN_COST) {
    const assignments = new Map<number, SolverCandidateQuote>();
    for (let i = 0; i < itemCount; i++) {
      let best: SolverCandidateQuote | null = null;
      for (const q of matrix[i].values()) {
        if (
          !best ||
          q.totalCostPaise < best.totalCostPaise ||
          (q.totalCostPaise === best.totalCostPaise &&
            (tierRank(q.equivalenceTier) < tierRank(best.equivalenceTier) ||
              (tierRank(q.equivalenceTier) === tierRank(best.equivalenceTier) &&
                q.distanceMeters < best.distanceMeters)))
        ) {
          best = q;
        }
      }
      if (best) assignments.set(i, best);
    }
    const selectedPharmacyIds = Array.from(
      new Set(Array.from(assignments.values()).map((a) => a.pharmacyId))
    );
    return { assignments, selectedPharmacyIds };
  }

  if (mode === BasketOptimizeMode.SINGLE_PHARMACY) {
    let bestSingle: {
      assignments: Map<number, SolverCandidateQuote>;
      coveredCount: number;
      objectiveScore: number;
    } | null = null;

    for (const p of pharmacies) {
      const candidate = evaluateSubset([p], itemCount, matrix);
      if (
        !bestSingle ||
        candidate.coveredCount > bestSingle.coveredCount ||
        (candidate.coveredCount === bestSingle.coveredCount &&
          candidate.objectiveScore < bestSingle.objectiveScore)
      ) {
        bestSingle = candidate;
      }
    }

    const assignments = bestSingle?.assignments ?? new Map();
    const selectedPharmacyIds = Array.from(
      new Set(Array.from(assignments.values()).map((a) => a.pharmacyId))
    );
    return { assignments, selectedPharmacyIds };
  }

  // BALANCED mode: maximize coverage, then minimize (cost + stopPenalty + distancePenalty)
  // Rank pharmacies by coverage and cap to top 12 for exact bitmask enumeration
  const rankedPharmacies = [...pharmacies].sort((a, b) => {
    const covA = matrix.filter((m) => m.has(a.pharmacyId)).length;
    const covB = matrix.filter((m) => m.has(b.pharmacyId)).length;
    if (covA !== covB) return covB - covA;
    return a.distanceMeters - b.distanceMeters;
  });
  const pool = rankedPharmacies.slice(0, 12);

  let bestBalanced: {
    assignments: Map<number, SolverCandidateQuote>;
    coveredCount: number;
    objectiveScore: number;
  } | null = null;

  const totalMasks = 1 << pool.length;
  for (let mask = 1; mask < totalMasks; mask++) {
    const subset: SolverPharmacyMeta[] = [];
    for (let bit = 0; bit < pool.length; bit++) {
      if ((mask & (1 << bit)) !== 0) subset.push(pool[bit]);
    }

    // Quick upper-bound check: can this subset cover all stockable items?
    let potentialCover = 0;
    for (let i = 0; i < itemCount; i++) {
      if (subset.some((p) => matrix[i].has(p.pharmacyId))) {
        potentialCover++;
      }
    }
    if (bestBalanced && potentialCover < bestBalanced.coveredCount) {
      continue;
    }
    if (pool.length === pharmacies.length && potentialCover < maxPossibleCover) {
      continue;
    }

    const candidate = evaluateSubset(subset, itemCount, matrix);
    if (
      !bestBalanced ||
      candidate.coveredCount > bestBalanced.coveredCount ||
      (candidate.coveredCount === bestBalanced.coveredCount &&
        candidate.objectiveScore < bestBalanced.objectiveScore)
    ) {
      bestBalanced = candidate;
    }
  }

  const assignments = bestBalanced?.assignments ?? new Map();
  const selectedPharmacyIds = Array.from(
    new Set(Array.from(assignments.values()).map((a) => a.pharmacyId))
  );
  return { assignments, selectedPharmacyIds };
}
