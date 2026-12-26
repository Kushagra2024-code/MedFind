export type Tier = 'A' | 'B' | 'C';

export type Reason =
  | 'MISSING_DATA'
  | 'INGREDIENT_SET_DIFFERS'
  | 'SALT_DIFFERS'
  | 'SALT_UNKNOWN'
  | 'STRENGTH_DIFFERS'
  | 'RATIO_DIFFERS'
  | 'FORM_CLASS_DIFFERS'
  | 'ROUTE_DIFFERS'
  | 'RELEASE_PROFILE_DIFFERS'
  | 'NTI_REQUIRES_REVIEW'
  | 'NEVER_INTERCHANGE'
  | 'MANUFACTURER_DIFFERS'
  | 'CLASS_NOT_APPROVED'
  | 'SALT_RULE_APPLIES'
  | 'EXACT_MATCH_APPROVED';

export interface IngredientPart {
  ingredientId: number;
  saltFormId: number | null; // null only if the ingredient has no salt (explicitly known)
  saltUnknown: boolean;
  strengthMg: string; // canonical decimal value string (in mg for mass units, or original unit otherwise)
  strengthUnit?: string; // canonical unit (e.g. 'mg', 'iu', 'ml', '%', 'meq', 'mmol')
  perBasis: 'PER_UNIT' | 'PER_5ML' | 'PER_ML' | 'PER_GRAM';
  expressedAs: 'SALT' | 'BASE';
}

export interface Signature {
  parts: IngredientPart[]; // sorted by ingredientId ascending
  formClass: string;
  release: string; // e.g. 'IR', 'SR', 'ER'
  route: string; // e.g. 'ORAL'
  manufacturerId?: number | string | null;
}

export interface Decision {
  tier: Tier;
  reasons: Reason[];
  ruleVersion: number;
  engineVersion: string;
}

export interface SaltRule {
  maxTier: Tier;
  approved: boolean;
}

export interface IngredientPolicyRecord {
  nti: boolean;
  neverInterchange: boolean;
  requireSameManufacturer?: boolean;
}

export interface EquivalenceClassRecord {
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'NEEDS_INFO';
  ruleVersion: number;
}

export interface RuleContext {
  version: number;
  saltRule: (
    ingredientId: number,
    saltFromId: number | null,
    saltToId: number | null
  ) => SaltRule | null;
  policy: (ingredientId: number) => IngredientPolicyRecord | null;
  classFor: (equivalenceKey: string) => EquivalenceClassRecord | null;
}

export interface CompositionInput {
  ingredientId: number;
  saltFormId?: number | null;
  saltUnknown?: boolean;
  strengthValue: string | number; // strictly decimal string or integer
  strengthUnit: string;
  perBasis?: 'PER_UNIT' | 'PER_5ML' | 'PER_ML' | 'PER_GRAM';
  expressedAs?: 'SALT' | 'BASE';
}

export interface MedicineRecord {
  formClass: string;
  releaseProfile: string;
  route: string;
  manufacturerId?: number | string | null;
  compositions: CompositionInput[];
}
