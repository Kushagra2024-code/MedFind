import { describe, expect, it } from 'vitest';
import { compare, ENGINE_VERSION } from '../src/compare.js';
import { normaliseStrength } from '../src/normalise.js';
import { equivalenceKey, toSignature } from '../src/signature.js';
import { RuleContext, Signature } from '../src/types.js';

describe('Equivalence Engine - compare()', () => {
  const baseApprovedContext: RuleContext = {
    version: 1,
    saltRule: () => null,
    policy: () => null,
    classFor: () => ({ status: 'APPROVED', ruleVersion: 1 }),
  };

  const createSig = (overrides?: Partial<Signature>): Signature => ({
    parts: [
      {
        ingredientId: 1,
        saltFormId: 10,
        saltUnknown: false,
        strengthMg: '500',
        perBasis: 'PER_UNIT',
        expressedAs: 'SALT',
      },
    ],
    formClass: 'TABLET',
    release: 'IR',
    route: 'ORAL',
    ...overrides,
  });

  it('1. exact 7-attribute match + approved class => A', () => {
    const ref = createSig();
    const cand = createSig();
    const res = compare(ref, cand, baseApprovedContext);

    expect(res.tier).toBe('A');
    expect(res.reasons).toContain('EXACT_MATCH_APPROVED');
    expect(res.ruleVersion).toBe(1);
    expect(res.engineVersion).toBe(ENGINE_VERSION);
  });

  it('2. exact 7-attribute match + unapproved class => B (CLASS_NOT_APPROVED)', () => {
    const unapprovedCtx: RuleContext = {
      ...baseApprovedContext,
      classFor: () => ({ status: 'PENDING', ruleVersion: 1 }),
    };

    const ref = createSig();
    const cand = createSig();
    const res = compare(ref, cand, unapprovedCtx);

    expect(res.tier).toBe('B');
    expect(res.reasons).toContain('CLASS_NOT_APPROVED');
  });

  it('3. salt mismatch, no rule => C (SALT_DIFFERS)', () => {
    const ref = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: 10, // tartrate
          saltUnknown: false,
          strengthMg: '50',
          perBasis: 'PER_UNIT',
          expressedAs: 'SALT',
        },
      ],
    });
    const cand = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: 20, // succinate
          saltUnknown: false,
          strengthMg: '50',
          perBasis: 'PER_UNIT',
          expressedAs: 'SALT',
        },
      ],
    });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('C');
    expect(res.reasons).toContain('SALT_DIFFERS');
  });

  it('4. salt mismatch with approved rule => B (SALT_RULE_APPLIES)', () => {
    const ruleCtx: RuleContext = {
      ...baseApprovedContext,
      saltRule: (ingId, from, to) => {
        if (ingId === 1 && from === 10 && to === 20) {
          return { maxTier: 'B', approved: true };
        }
        return null;
      },
    };

    const ref = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: 10,
          saltUnknown: false,
          strengthMg: '50',
          perBasis: 'PER_UNIT',
          expressedAs: 'SALT',
        },
      ],
    });
    const cand = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: 20,
          saltUnknown: false,
          strengthMg: '50',
          perBasis: 'PER_UNIT',
          expressedAs: 'SALT',
        },
      ],
    });

    const res = compare(ref, cand, ruleCtx);
    expect(res.tier).toBe('B');
    expect(res.reasons).toContain('SALT_RULE_APPLIES');
  });

  it('5. strength 500mg vs 50mg => C (STRENGTH_DIFFERS)', () => {
    const ref = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: 10,
          saltUnknown: false,
          strengthMg: '500',
          perBasis: 'PER_UNIT',
          expressedAs: 'SALT',
        },
      ],
    });
    const cand = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: 10,
          saltUnknown: false,
          strengthMg: '50',
          perBasis: 'PER_UNIT',
          expressedAs: 'SALT',
        },
      ],
    });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('C');
    expect(res.reasons).toContain('STRENGTH_DIFFERS');
  });

  it('6. strength 0.5g vs 500mg => equal after normalisation', () => {
    const strengthG = normaliseStrength('0.5', 'g');
    const strengthMg = normaliseStrength('500', 'mg');

    expect(strengthG).toBe('500');
    expect(strengthMg).toBe('500');

    const ref = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: null,
          saltUnknown: false,
          strengthMg: strengthG,
          perBasis: 'PER_UNIT',
          expressedAs: 'BASE',
        },
      ],
    });
    const cand = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: null,
          saltUnknown: false,
          strengthMg: strengthMg,
          perBasis: 'PER_UNIT',
          expressedAs: 'BASE',
        },
      ],
    });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('A');
  });

  it('7. combination ratio mismatch => C (RATIO_DIFFERS or STRENGTH_DIFFERS)', () => {
    // Drug A + Drug B (ratio 500/50 vs 500/100)
    const ref = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: null,
          saltUnknown: false,
          strengthMg: '500',
          perBasis: 'PER_UNIT',
          expressedAs: 'BASE',
        },
        {
          ingredientId: 2,
          saltFormId: null,
          saltUnknown: false,
          strengthMg: '50',
          perBasis: 'PER_UNIT',
          expressedAs: 'BASE',
        },
      ],
    });
    const cand = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: null,
          saltUnknown: false,
          strengthMg: '500',
          perBasis: 'PER_UNIT',
          expressedAs: 'BASE',
        },
        {
          ingredientId: 2,
          saltFormId: null,
          saltUnknown: false,
          strengthMg: '100',
          perBasis: 'PER_UNIT',
          expressedAs: 'BASE',
        },
      ],
    });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('C');
    expect(res.reasons).toContain('STRENGTH_DIFFERS');
  });

  it('8. IR vs SR => C (RELEASE_PROFILE_DIFFERS)', () => {
    const ref = createSig({ release: 'IR' });
    const cand = createSig({ release: 'SR' });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('C');
    expect(res.reasons).toContain('RELEASE_PROFILE_DIFFERS');
  });

  it('9. UNSPECIFIED release => C (MISSING_DATA)', () => {
    const ref = createSig({ release: 'UNSPECIFIED' });
    const cand = createSig({ release: 'IR' });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('C');
    expect(res.reasons).toContain('MISSING_DATA');
  });

  it('10. saltUnknown on candidate => C (MISSING_DATA)', () => {
    const ref = createSig();
    const cand = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: null,
          saltUnknown: true, // source did not record salt
          strengthMg: '500',
          perBasis: 'PER_UNIT',
          expressedAs: 'SALT',
        },
      ],
    });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('C');
    expect(res.reasons).toContain('MISSING_DATA');
  });

  it('11. route differs => C (ROUTE_DIFFERS)', () => {
    const ref = createSig({ route: 'ORAL' });
    const cand = createSig({ route: 'TOPICAL' });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('C');
    expect(res.reasons).toContain('ROUTE_DIFFERS');
  });

  it('12. NTI ingredient, all equal, approved class => B (NTI_REQUIRES_REVIEW)', () => {
    const ntiCtx: RuleContext = {
      ...baseApprovedContext,
      policy: (ingId) => (ingId === 1 ? { nti: true, neverInterchange: false } : null),
    };

    const ref = createSig();
    const cand = createSig();
    const res = compare(ref, cand, ntiCtx);

    expect(res.tier).toBe('B');
    expect(res.reasons).toContain('NTI_REQUIRES_REVIEW');
  });

  it('13. never-interchange policy => C (NEVER_INTERCHANGE)', () => {
    const neverCtx: RuleContext = {
      ...baseApprovedContext,
      policy: (ingId) => (ingId === 1 ? { nti: false, neverInterchange: true } : null),
    };

    const ref = createSig();
    const cand = createSig();
    const res = compare(ref, cand, neverCtx);

    expect(res.tier).toBe('C');
    expect(res.reasons).toContain('NEVER_INTERCHANGE');
  });

  it('14. class approved under older rule_version => not A', () => {
    const oldVersionCtx: RuleContext = {
      version: 2,
      saltRule: () => null,
      policy: () => null,
      classFor: () => ({ status: 'APPROVED', ruleVersion: 1 }), // approved under v1, current is v2
    };

    const ref = createSig();
    const cand = createSig();
    const res = compare(ref, cand, oldVersionCtx);

    expect(res.tier).toBe('B');
    expect(res.reasons).toContain('CLASS_NOT_APPROVED');
  });

  it('15. symmetry: compare(a,b).tier === compare(b,a).tier for non-directional rules', () => {
    const sigA = createSig({ release: 'IR' });
    const sigB = createSig({ release: 'SR' });

    const resAB = compare(sigA, sigB, baseApprovedContext);
    const resBA = compare(sigB, sigA, baseApprovedContext);

    expect(resAB.tier).toBe(resBA.tier);
    expect(resAB.reasons).toEqual(resBA.reasons);
  });

  it('16. idempotent + deterministic: same inputs => same decision & hash', () => {
    const sigA = createSig();
    const sigB = createSig();

    const key1 = equivalenceKey(sigA);
    const key2 = equivalenceKey(sigB);
    expect(key1).toBe(key2);

    const res1 = compare(sigA, sigB, baseApprovedContext);
    const res2 = compare(sigA, sigB, baseApprovedContext);

    expect(res1).toEqual(res2);
  });

  it('17. unit mixing: 1000mcg vs 1mg => equal after normalisation', () => {
    const mcg = normaliseStrength('1000', 'mcg');
    const mg = normaliseStrength('1', 'mg');

    expect(mcg).toBe('1');
    expect(mg).toBe('1');

    const ref = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: null,
          saltUnknown: false,
          strengthMg: mcg,
          perBasis: 'PER_UNIT',
          expressedAs: 'BASE',
        },
      ],
    });
    const cand = createSig({
      parts: [
        {
          ingredientId: 1,
          saltFormId: null,
          saltUnknown: false,
          strengthMg: mg,
          perBasis: 'PER_UNIT',
          expressedAs: 'BASE',
        },
      ],
    });

    const res = compare(ref, cand, baseApprovedContext);
    expect(res.tier).toBe('A');
  });

  it('18. toSignature parses valid medicine and flags missing attributes', () => {
    const validMed = {
      formClass: 'TABLET',
      releaseProfile: 'IR',
      route: 'ORAL',
      compositions: [
        {
          ingredientId: 1,
          saltFormId: null,
          strengthValue: '500',
          strengthUnit: 'mg',
          perBasis: 'PER_UNIT' as const,
          expressedAs: 'BASE' as const,
        },
      ],
    };

    const sig = toSignature(validMed);
    expect('error' in sig).toBe(false);
    if (!('error' in sig)) {
      expect(sig.parts[0].strengthMg).toBe('500');
    }

    const invalidMed = {
      formClass: 'TABLET',
      releaseProfile: 'UNSPECIFIED',
      route: 'ORAL',
      compositions: [],
    };

    const err = toSignature(invalidMed);
    expect('error' in err).toBe(true);
    if ('error' in err) {
      expect(err.fields).toContain('releaseProfile');
      expect(err.fields).toContain('compositions');
    }
  });

  it('19. preserves canonical unit: 500 IU vs 500 mg => C (STRENGTH_DIFFERS)', () => {
    const iuSig = toSignature({
      formClass: 'TABLET',
      releaseProfile: 'IR',
      route: 'ORAL',
      compositions: [
        {
          ingredientId: 1,
          saltFormId: null,
          strengthValue: '500',
          strengthUnit: 'IU',
        },
      ],
    });
    const mgSig = toSignature({
      formClass: 'TABLET',
      releaseProfile: 'IR',
      route: 'ORAL',
      compositions: [
        {
          ingredientId: 1,
          saltFormId: null,
          strengthValue: '500',
          strengthUnit: 'mg',
        },
      ],
    });

    expect('error' in iuSig || 'error' in mgSig).toBe(false);
    if (!('error' in iuSig) && !('error' in mgSig)) {
      expect(iuSig.parts[0].strengthUnit).toBe('iu');
      expect(mgSig.parts[0].strengthUnit).toBe('mg');
      expect(equivalenceKey(iuSig)).not.toBe(equivalenceKey(mgSig));

      const res = compare(iuSig, mgSig, baseApprovedContext);
      expect(res.tier).toBe('C');
      expect(res.reasons).toContain('STRENGTH_DIFFERS');
    }
  });

  it('20. requireSameManufacturer policy blocks cross-manufacturer substitution as C', () => {
    const sameMfgCtx: RuleContext = {
      ...baseApprovedContext,
      policy: (ingId) =>
        ingId === 1 ? { nti: false, neverInterchange: false, requireSameManufacturer: true } : null,
    };

    const ref = createSig({ manufacturerId: 'mfg-1' });
    const diffCand = createSig({ manufacturerId: 'mfg-2' });
    const sameCand = createSig({ manufacturerId: 'mfg-1' });

    const blocked = compare(ref, diffCand, sameMfgCtx);
    expect(blocked.tier).toBe('C');
    expect(blocked.reasons).toContain('MANUFACTURER_DIFFERS');

    const allowed = compare(ref, sameCand, sameMfgCtx);
    expect(allowed.tier).toBe('A');
  });
});
