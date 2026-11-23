import { Decimal } from 'decimal.js';
import type { IngredientPart, Signature } from './types.js';

/**
 * Normalises medicine strength value to canonical mg decimal string.
 * Never uses floating-point arithmetic.
 * e.g.:
 *  500 mg -> "500"
 *  0.5 g  -> "500"
 *  1000 mcg -> "1"
 *  50000 IU -> "50000" (preserved as exact decimal string)
 */
export function normaliseStrength(value: string | number, unit: string): string {
  const cleanVal = typeof value === 'number' ? value.toString() : value.trim();
  const d = new Decimal(cleanVal);
  const u = unit.trim().toLowerCase();

  switch (u) {
    case 'g':
      return d.mul(1000).toString();
    case 'mg':
      return d.toString();
    case 'mcg':
    case 'μg':
    case 'ug':
      return d.div(1000).toString();
    case 'iu':
    case 'ml':
    case '%':
    case 'meq':
    case 'mmol':
    default:
      return d.toString();
  }
}

/**
 * Exact decimal equality comparison. Returns true if two decimal strings represent the same value.
 * e.g. decEq("500", "500.00") is true.
 */
export function decEq(a: string, b: string): boolean {
  try {
    return new Decimal(a).equals(new Decimal(b));
  } catch {
    return false;
  }
}

/**
 * Checks whether two sets of ingredient parts have the exact same combination ratios.
 */
export function ratioEq(refParts: IngredientPart[], candParts: IngredientPart[]): boolean {
  if (refParts.length !== candParts.length) return false;
  if (refParts.length <= 1) return true;

  // Parts are sorted by ingredientId ascending
  const baseRef = new Decimal(refParts[0].strengthMg);
  const baseCand = new Decimal(candParts[0].strengthMg);

  if (baseRef.isZero() || baseCand.isZero()) return false;

  for (let i = 1; i < refParts.length; i++) {
    const refVal = new Decimal(refParts[i].strengthMg);
    const candVal = new Decimal(candParts[i].strengthMg);

    if (refVal.isZero() || candVal.isZero()) return false;

    // ref[0] / ref[i] === cand[0] / cand[i] => baseRef * candVal === baseCand * refVal
    const prod1 = baseRef.mul(candVal);
    const prod2 = baseCand.mul(refVal);

    if (!prod1.equals(prod2)) {
      return false;
    }
  }

  return true;
}

/**
 * Checks if a signature contains any missing or unknown data.
 */
export function hasMissing(s: Signature): boolean {
  if (!s.parts || s.parts.length === 0) return true;
  if (!s.formClass || s.formClass.trim() === '') return true;
  if (!s.route || s.route.trim() === '') return true;
  if (!s.release || s.release === 'UNSPECIFIED' || s.release.trim() === '') return true;

  for (const part of s.parts) {
    if (part.saltUnknown) return true;
    if (!part.strengthMg || part.strengthMg.trim() === '') return true;
    if (!part.perBasis) return true;
  }

  return false;
}

/**
 * Set equality check for two lists of ingredient IDs.
 */
export function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  for (const item of b) {
    if (!setA.has(item)) return false;
  }
  return true;
}
