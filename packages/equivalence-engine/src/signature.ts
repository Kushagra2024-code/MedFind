import crypto from 'crypto';
import { normaliseStrengthWithUnit } from './normalise.js';
import { IngredientPart, MedicineRecord, Signature } from './types.js';

/**
 * Deterministic JSON stringifier that sorts object keys alphabetically at every level.
 * Guarantees stable hashing across runtimes and node processes.
 */
export function stableStringify(obj: unknown): string {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }

  if (Array.isArray(obj)) {
    return `[${obj.map((item) => stableStringify(item)).join(',')}]`;
  }

  const keys = Object.keys(obj as Record<string, unknown>).sort();
  const entries = keys.map((key) => {
    const val = (obj as Record<string, unknown>)[key];
    return `${JSON.stringify(key)}:${stableStringify(val)}`;
  });

  return `{${entries.join(',')}}`;
}

/**
 * Computes SHA-256 equivalence key from canonical Signature chemical/form/route/release identity.
 */
export function equivalenceKey(s: Signature): string {
  const canonicalPayload = {
    parts: s.parts,
    formClass: s.formClass,
    release: s.release,
    route: s.route,
  };
  const json = stableStringify(canonicalPayload);
  return crypto.createHash('sha256').update(json).digest('hex');
}

/**
 * Normalises a medicine database record into a canonical Signature.
 * If mandatory fields are missing or unspecified, returns an error object identifying the fields.
 */
export function toSignature(
  m: MedicineRecord
): Signature | { error: 'MISSING_DATA'; fields: string[] } {
  const missingFields: string[] = [];

  if (!m.formClass || m.formClass.trim() === '') {
    missingFields.push('formClass');
  }
  if (!m.releaseProfile || m.releaseProfile === 'UNSPECIFIED' || m.releaseProfile.trim() === '') {
    missingFields.push('releaseProfile');
  }
  if (!m.route || m.route.trim() === '') {
    missingFields.push('route');
  }
  if (!m.compositions || m.compositions.length === 0) {
    missingFields.push('compositions');
  }

  if (missingFields.length > 0) {
    return { error: 'MISSING_DATA', fields: missingFields };
  }

  const parts: IngredientPart[] = [];

  for (const comp of m.compositions) {
    if (comp.saltUnknown) {
      missingFields.push(`saltUnknown_for_ingredient_${comp.ingredientId}`);
    }

    const { canonicalValue, canonicalUnit } = normaliseStrengthWithUnit(
      comp.strengthValue,
      comp.strengthUnit
    );

    parts.push({
      ingredientId: comp.ingredientId,
      saltFormId: comp.saltFormId ?? null,
      saltUnknown: !!comp.saltUnknown,
      strengthMg: canonicalValue,
      strengthUnit: canonicalUnit,
      perBasis: comp.perBasis ?? 'PER_UNIT',
      expressedAs: comp.expressedAs ?? 'SALT',
    });
  }

  if (missingFields.length > 0) {
    return { error: 'MISSING_DATA', fields: missingFields };
  }

  // Sort parts deterministically by ingredientId ascending
  parts.sort((a, b) => a.ingredientId - b.ingredientId);

  return {
    parts,
    formClass: m.formClass.trim().toUpperCase(),
    release: m.releaseProfile.trim().toUpperCase(),
    route: m.route.trim().toUpperCase(),
    ...(m.manufacturerId !== undefined ? { manufacturerId: m.manufacturerId } : {}),
  };
}
