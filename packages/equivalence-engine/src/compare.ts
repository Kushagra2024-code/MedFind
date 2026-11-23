import { decEq, hasMissing, ratioEq, sameSet } from './normalise.js';
import { equivalenceKey } from './signature.js';
import { Decision, Reason, RuleContext, Signature, Tier } from './types.js';

export const ENGINE_VERSION = '1.0.0';

function resultC(reasons: Reason[], ctx: RuleContext): Decision {
  return {
    tier: 'C',
    reasons,
    ruleVersion: ctx.version,
    engineVersion: ENGINE_VERSION,
  };
}

/**
 * 8-Parameter Clinical Equivalence Algorithm.
 * Implements strict, conservative matching per MediFind Blueprint §8.4.
 *
 * Parameters checked:
 * 1. Active Ingredient(s) (Set equality)
 * 2. Exact Salt Form (with approved interchange exceptions)
 * 3. Combination Ratio
 * 4. Individual Strength (Exact decimal comparison in canonical mg)
 * 5. Dosage Form Class (Interchangeable form class)
 * 6. Release Profile (IR vs SR/ER/etc.)
 * 7. Route of Administration
 * 8. Clinical Validation Rule (Ingredient policies & Pharmacist-approved class)
 */
export function compare(ref: Signature, cand: Signature, ctx: RuleContext): Decision {
  const reasons: Reason[] = [];

  // 1. Guard: Check for missing or unspecified attributes
  if (hasMissing(ref) || hasMissing(cand)) {
    return resultC(['MISSING_DATA'], ctx);
  }

  // 2. Active Ingredients (#1)
  const refIngIds = ref.parts.map((p) => p.ingredientId);
  const candIngIds = cand.parts.map((p) => p.ingredientId);
  if (!sameSet(refIngIds, candIngIds)) {
    return resultC(['INGREDIENT_SET_DIFFERS'], ctx);
  }

  // 3. Route (#7) and Form Class (#5) — Hard block if different
  if (ref.route !== cand.route) {
    return resultC(['ROUTE_DIFFERS'], ctx);
  }
  if (ref.formClass !== cand.formClass) {
    return resultC(['FORM_CLASS_DIFFERS'], ctx);
  }

  // 4. Strength (#4) and Expression — Exact decimal comparison
  for (const rp of ref.parts) {
    const cp = cand.parts.find((p) => p.ingredientId === rp.ingredientId);
    if (!cp) {
      return resultC(['INGREDIENT_SET_DIFFERS'], ctx);
    }

    if (rp.perBasis !== cp.perBasis || !decEq(rp.strengthMg, cp.strengthMg)) {
      return resultC(['STRENGTH_DIFFERS'], ctx);
    }

    if (rp.expressedAs !== cp.expressedAs) {
      return resultC(['STRENGTH_DIFFERS'], ctx);
    }
  }

  // Combination Ratio (#3)
  if (!ratioEq(ref.parts, cand.parts)) {
    return resultC(['RATIO_DIFFERS'], ctx);
  }

  // 5. Salt Form (#2) — Block unless reviewer-approved salt interchange rule exists
  let capB = false;
  for (const rp of ref.parts) {
    const cp = cand.parts.find((p) => p.ingredientId === rp.ingredientId)!;
    if (rp.saltFormId !== cp.saltFormId) {
      const rule = ctx.saltRule(rp.ingredientId, rp.saltFormId, cp.saltFormId);
      if (!rule || !rule.approved) {
        return resultC(['SALT_DIFFERS'], ctx);
      }
      capB = true;
      reasons.push('SALT_RULE_APPLIES');
    }
  }

  // 6. Policy (#8, Part 1): Narrow Therapeutic Index (NTI) or Never-Interchange
  for (const p of ref.parts) {
    const pol = ctx.policy(p.ingredientId);
    if (pol?.neverInterchange) {
      reasons.push('NEVER_INTERCHANGE');
      capB = true;
    } else if (pol?.nti) {
      reasons.push('NTI_REQUIRES_REVIEW');
      capB = true;
    }
  }

  // 7. Release Profile (#6)
  if (ref.release !== cand.release) {
    reasons.push('RELEASE_PROFILE_DIFFERS');
    capB = true;
  }

  // 8. Tier Assignment (#8, Part 2): Needs an approved class under the current rule version for Tier A
  if (capB) {
    return {
      tier: 'B',
      reasons,
      ruleVersion: ctx.version,
      engineVersion: ENGINE_VERSION,
    };
  }

  const cls = ctx.classFor(equivalenceKey(ref));
  if (cls?.status === 'APPROVED' && cls.ruleVersion === ctx.version) {
    return {
      tier: 'A',
      reasons: ['EXACT_MATCH_APPROVED'],
      ruleVersion: ctx.version,
      engineVersion: ENGINE_VERSION,
    };
  }

  return {
    tier: 'B',
    reasons: ['CLASS_NOT_APPROVED'],
    ruleVersion: ctx.version,
    engineVersion: ENGINE_VERSION,
  };
}
