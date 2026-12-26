import { z } from 'zod';

// ==========================================
// 1. Enums and Const Types
// ==========================================

export const UserRole = {
  CITIZEN: 'CITIZEN',
  PHARMACY_OWNER: 'PHARMACY_OWNER',
  PHARMACY_STAFF: 'PHARMACY_STAFF',
  CLINICAL_REVIEWER: 'CLINICAL_REVIEWER',
  ADMIN: 'ADMIN',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const PharmacyKind = {
  PARTNER: 'PARTNER',
  DIRECTORY: 'DIRECTORY',
  JAN_AUSHADHI_KENDRA: 'JAN_AUSHADHI_KENDRA',
} as const;
export type PharmacyKind = (typeof PharmacyKind)[keyof typeof PharmacyKind];

export const VerifyStatus = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
} as const;
export type VerifyStatus = (typeof VerifyStatus)[keyof typeof VerifyStatus];

export const StockStatus = {
  IN_STOCK: 'IN_STOCK',
  LOW: 'LOW',
  OUT: 'OUT',
  UNKNOWN: 'UNKNOWN',
} as const;
export type StockStatus = (typeof StockStatus)[keyof typeof StockStatus];

export const ReleaseProfile = {
  IR: 'IR',
  SR: 'SR',
  ER: 'ER',
  XR: 'XR',
  CR: 'CR',
  MR: 'MR',
  DR: 'DR',
  EC: 'EC',
  ODT: 'ODT',
  UNSPECIFIED: 'UNSPECIFIED',
} as const;
export type ReleaseProfile = (typeof ReleaseProfile)[keyof typeof ReleaseProfile];

export const RouteAdmin = {
  ORAL: 'ORAL',
  TOPICAL: 'TOPICAL',
  INJECTABLE_IV: 'INJECTABLE_IV',
  INJECTABLE_IM: 'INJECTABLE_IM',
  INJECTABLE_SC: 'INJECTABLE_SC',
  OPHTHALMIC: 'OPHTHALMIC',
  OTIC: 'OTIC',
  NASAL: 'NASAL',
  INHALATION: 'INHALATION',
  RECTAL: 'RECTAL',
  VAGINAL: 'VAGINAL',
  SUBLINGUAL: 'SUBLINGUAL',
  OTHER: 'OTHER',
} as const;
export type RouteAdmin = (typeof RouteAdmin)[keyof typeof RouteAdmin];

export const EquivTier = {
  A: 'A',
  B: 'B',
  C: 'C',
} as const;
export type EquivTier = (typeof EquivTier)[keyof typeof EquivTier];

export const ReviewStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  NEEDS_INFO: 'NEEDS_INFO',
} as const;
export type ReviewStatus = (typeof ReviewStatus)[keyof typeof ReviewStatus];

export const PriceSource = {
  MRP_PUBLISHED: 'MRP_PUBLISHED',
  NPPA_CEILING: 'NPPA_CEILING',
  PMBJP_CATALOGUE: 'PMBJP_CATALOGUE',
} as const;
export type PriceSource = (typeof PriceSource)[keyof typeof PriceSource];

export const FreshnessBand = {
  FRESH: 'FRESH',
  AGING: 'AGING',
  STALE: 'STALE',
} as const;
export type FreshnessBand = (typeof FreshnessBand)[keyof typeof FreshnessBand];

export const PerBasis = {
  PER_UNIT: 'PER_UNIT',
  PER_5ML: 'PER_5ML',
  PER_ML: 'PER_ML',
  PER_GRAM: 'PER_GRAM',
} as const;
export type PerBasis = (typeof PerBasis)[keyof typeof PerBasis];

export const ExpressedAs = {
  SALT: 'SALT',
  BASE: 'BASE',
} as const;
export type ExpressedAs = (typeof ExpressedAs)[keyof typeof ExpressedAs];

export const DataStatus = {
  DRAFT: 'DRAFT',
  COMPLETE: 'COMPLETE',
  VERIFIED: 'VERIFIED',
  DEPRECATED: 'DEPRECATED',
} as const;
export type DataStatus = (typeof DataStatus)[keyof typeof DataStatus];

export const TrustLevel = {
  OFFICIAL: 'OFFICIAL',
  PARTNER: 'PARTNER',
  CROWD: 'CROWD',
  DERIVED: 'DERIVED',
} as const;
export type TrustLevel = (typeof TrustLevel)[keyof typeof TrustLevel];

export const LocationSource = {
  MANUAL_PIN: 'MANUAL_PIN',
  OSM: 'OSM',
  PMBJP_GEOCODED: 'PMBJP_GEOCODED',
  PINCODE_CENTROID: 'PINCODE_CENTROID',
} as const;
export type LocationSource = (typeof LocationSource)[keyof typeof LocationSource];

export const DocType = {
  DRUG_LICENCE: 'DRUG_LICENCE',
  ID_PROOF: 'ID_PROOF',
  SHOP_PHOTO: 'SHOP_PHOTO',
  GST: 'GST',
} as const;
export type DocType = (typeof DocType)[keyof typeof DocType];

export const UpdateSource = {
  MANUAL: 'MANUAL',
  CSV: 'CSV',
  API: 'API',
} as const;
export type UpdateSource = (typeof UpdateSource)[keyof typeof UpdateSource];

export const UploadStatus = {
  QUEUED: 'QUEUED',
  PROCESSING: 'PROCESSING',
  NEEDS_REVIEW: 'NEEDS_REVIEW',
  COMMITTED: 'COMMITTED',
  FAILED: 'FAILED',
  DUPLICATE: 'DUPLICATE',
} as const;
export type UploadStatus = (typeof UploadStatus)[keyof typeof UploadStatus];

export const UploadRowState = {
  MATCHED: 'MATCHED',
  AMBIGUOUS: 'AMBIGUOUS',
  REJECTED: 'REJECTED',
  COMMITTED: 'COMMITTED',
} as const;
export type UploadRowState = (typeof UploadRowState)[keyof typeof UploadRowState];

export const MatchMethod = {
  SKU_MAP: 'SKU_MAP',
  EXACT: 'EXACT',
  FUZZY: 'FUZZY',
  MANUAL: 'MANUAL',
} as const;
export type MatchMethod = (typeof MatchMethod)[keyof typeof MatchMethod];

export const InputMode = {
  TEXT: 'TEXT',
  VOICE: 'VOICE',
  OCR: 'OCR',
  BARCODE: 'BARCODE',
} as const;
export type InputMode = (typeof InputMode)[keyof typeof InputMode];

export const ReviewTaskKind = {
  CLASS_APPROVAL: 'CLASS_APPROVAL',
  TIER_B_EDGE: 'TIER_B_EDGE',
  SALT_RULE: 'SALT_RULE',
  POLICY: 'POLICY',
  DATA_FIX: 'DATA_FIX',
} as const;
export type ReviewTaskKind = (typeof ReviewTaskKind)[keyof typeof ReviewTaskKind];

// ==========================================
// 2. Auth Schemas
// ==========================================

export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(1, 'Full name is required'),
  role: z
    .enum([UserRole.CITIZEN, UserRole.PHARMACY_OWNER])
    .default(UserRole.CITIZEN),
  language: z.string().default('en'),
});
export type RegisterDto = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});
export type LoginDto = z.infer<typeof LoginSchema>;

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>;

export const GoogleAuthSchema = z.object({
  idToken: z.string().min(1, 'ID Token is required'),
});
export type GoogleAuthDto = z.infer<typeof GoogleAuthSchema>;

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string().nullable(),
  role: z.enum([
    UserRole.CITIZEN,
    UserRole.PHARMACY_OWNER,
    UserRole.PHARMACY_STAFF,
    UserRole.CLINICAL_REVIEWER,
    UserRole.ADMIN,
  ]),
  language: z.string(),
  pharmacyId: z.string().uuid().optional(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthResponseSchema = z.object({
  user: AuthUserSchema,
  accessToken: z.string(),
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export interface JwtTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  language: string;
}

// ==========================================
// 3. Medicine & Search Schemas
// ==========================================

export const SearchMedicineQuerySchema = z.object({
  q: z.string().min(1, 'Search query cannot be empty'),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius_m: z.coerce.number().min(500).max(50000).default(3000),
  input_mode: z
    .enum([InputMode.TEXT, InputMode.VOICE, InputMode.OCR, InputMode.BARCODE])
    .default(InputMode.TEXT),
  lang: z.string().default('en'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
export type SearchMedicineQuery = z.infer<typeof SearchMedicineQuerySchema>;

export const MedicineCompositionItemSchema = z.object({
  ingredientId: z.number().int(),
  ingredientName: z.string(),
  saltFormId: z.number().int().nullable(),
  saltName: z.string().nullable(),
  saltUnknown: z.boolean(),
  strengthValue: z.string(), // numeric decimal string (e.g. "500.0000")
  strengthUnit: z.string(),
  perBasis: z.enum([
    PerBasis.PER_UNIT,
    PerBasis.PER_5ML,
    PerBasis.PER_ML,
    PerBasis.PER_GRAM,
  ]),
  expressedAs: z.enum([ExpressedAs.SALT, ExpressedAs.BASE]),
});
export type MedicineCompositionItem = z.infer<typeof MedicineCompositionItemSchema>;

export const MedicineDetailSchema = z.object({
  id: z.string().uuid(),
  brandName: z.string(),
  isGeneric: z.boolean(),
  manufacturerId: z.number().int().nullable(),
  manufacturerName: z.string().nullable(),
  dosageFormId: z.number().int(),
  dosageFormName: z.string(),
  formClass: z.string(),
  releaseProfile: z.enum([
    ReleaseProfile.IR,
    ReleaseProfile.SR,
    ReleaseProfile.ER,
    ReleaseProfile.XR,
    ReleaseProfile.CR,
    ReleaseProfile.MR,
    ReleaseProfile.DR,
    ReleaseProfile.EC,
    ReleaseProfile.ODT,
    ReleaseProfile.UNSPECIFIED,
  ]),
  route: z.enum([
    RouteAdmin.ORAL,
    RouteAdmin.TOPICAL,
    RouteAdmin.INJECTABLE_IV,
    RouteAdmin.INJECTABLE_IM,
    RouteAdmin.INJECTABLE_SC,
    RouteAdmin.OPHTHALMIC,
    RouteAdmin.OTIC,
    RouteAdmin.NASAL,
    RouteAdmin.INHALATION,
    RouteAdmin.RECTAL,
    RouteAdmin.VAGINAL,
    RouteAdmin.SUBLINGUAL,
    RouteAdmin.OTHER,
  ]),
  packSize: z.number().int().nullable(),
  packUnit: z.string().nullable(),
  mrpPaise: z.number().int().nullable(),
  pmbjpDrugCode: z.string().nullable(),
  equivalenceKey: z.string().nullable(),
  classId: z.string().uuid().nullable(),
  dataStatus: z.enum([
    DataStatus.DRAFT,
    DataStatus.COMPLETE,
    DataStatus.VERIFIED,
    DataStatus.DEPRECATED,
  ]),
  compositions: z.array(MedicineCompositionItemSchema),
});
export type MedicineDetail = z.infer<typeof MedicineDetailSchema>;

export const MedicineSearchItemSchema = z.object({
  id: z.string().uuid(),
  brandName: z.string(),
  isGeneric: z.boolean(),
  manufacturerName: z.string().nullable(),
  dosageFormName: z.string(),
  formClass: z.string(),
  releaseProfile: z.string(),
  route: z.string(),
  mrpPaise: z.number().int().nullable(),
  pmbjpDrugCode: z.string().nullable(),
  compositions: z.array(
    z.object({
      ingredientName: z.string(),
      strengthValue: z.string(),
      strengthUnit: z.string(),
    })
  ),
  similarityScore: z.number().optional(),
});
export type MedicineSearchItem = z.infer<typeof MedicineSearchItemSchema>;

// ==========================================
// 4. Equivalence & Alternatives Schemas
// ==========================================

export const AlternativesQuerySchema = z.object({
  tier: z.enum([EquivTier.A, EquivTier.B]).optional(),
  inStockOnly: z
    .string()
    .transform((val) => val === 'true')
    .optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius_m: z.coerce.number().min(500).max(50000).default(3000),
});
export type AlternativesQuery = z.infer<typeof AlternativesQuerySchema>;

export const AlternativeItemSchema = z.object({
  medicine: MedicineDetailSchema,
  tier: z.enum([EquivTier.A, EquivTier.B]),
  reasons: z.array(z.string()),
  ruleVersion: z.number().int(),
  isClassApproved: z.boolean(),
  bestPricePaise: z.number().int().nullable(),
  bestPriceSource: z
    .enum([
      PriceSource.MRP_PUBLISHED,
      PriceSource.NPPA_CEILING,
      PriceSource.PMBJP_CATALOGUE,
      'STORE_REPORTED',
    ])
    .nullable(),
  savingsPaise: z.number().int().nullable(),
  savingsPercentage: z.number().nullable(),
  inStockPharmaciesCount: z.number().int().default(0),
  explanation: z.string().optional(),
});
export type AlternativeItem = z.infer<typeof AlternativeItemSchema>;

export const AlternativesResponseSchema = z.object({
  reference: MedicineDetailSchema,
  alternatives: z.array(AlternativeItemSchema),
  total: z.number().int(),
  clinicalNotice: z.string(),
});
export type AlternativesResponse = z.infer<typeof AlternativesResponseSchema>;

// ==========================================
// 5. Pharmacy & Inventory Schemas
// ==========================================

export const RegisterPharmacySchema = z.object({
  name: z.string().min(1, 'Pharmacy name is required'),
  kind: z
    .enum([PharmacyKind.PARTNER, PharmacyKind.DIRECTORY, PharmacyKind.JAN_AUSHADHI_KENDRA])
    .default(PharmacyKind.PARTNER),
  addressLine: z.string().min(1, 'Address is required'),
  pincode: z.string().regex(/^\d{6}$/, 'Must be a 6-digit Indian pincode'),
  district: z.string().min(1, 'District is required'),
  state: z.string().min(1, 'State is required'),
  phone: z.string().min(10, 'Valid phone number is required'),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  drugLicenceNo: z.string().min(1, 'Drug licence number is required'),
  openingHours: z.record(z.array(z.tuple([z.string(), z.string()]))).optional(),
});
export type RegisterPharmacyDto = z.infer<typeof RegisterPharmacySchema>;

export const NearbyPharmaciesQuerySchema = z.object({
  medicineId: z.string().uuid().optional(),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius_m: z.coerce.number().min(500).max(50000).default(3000),
  openNow: z
    .string()
    .transform((val) => val === 'true')
    .optional(),
  inStockOnly: z
    .string()
    .transform((val) => val === 'true')
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type NearbyPharmaciesQuery = z.infer<typeof NearbyPharmaciesQuerySchema>;

export const PharmacyNearbyItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  kind: z.enum([
    PharmacyKind.PARTNER,
    PharmacyKind.DIRECTORY,
    PharmacyKind.JAN_AUSHADHI_KENDRA,
  ]),
  addressLine: z.string().nullable(),
  pincode: z.string().nullable(),
  district: z.string().nullable(),
  state: z.string().nullable(),
  phone: z.string().nullable(),
  lat: z.number(),
  lng: z.number(),
  distanceMeters: z.number().int(),
  drugLicenceNo: z.string().nullable(),
  verifyStatus: z.enum([
    VerifyStatus.PENDING,
    VerifyStatus.VERIFIED,
    VerifyStatus.REJECTED,
    VerifyStatus.SUSPENDED,
  ]),
  stockStatus: z.enum([
    StockStatus.IN_STOCK,
    StockStatus.LOW,
    StockStatus.OUT,
    StockStatus.UNKNOWN,
  ]),
  quantity: z.number().int().nullable(),
  pricePaise: z.number().int().nullable(),
  lastConfirmedAt: z.string().nullable(),
  freshnessBand: z.enum([FreshnessBand.FRESH, FreshnessBand.AGING, FreshnessBand.STALE]),
  openingHours: z.any().nullable(),
  isPartner: z.boolean(),
});
export type PharmacyNearbyItem = z.infer<typeof PharmacyNearbyItemSchema>;

export const UpdateInventoryItemSchema = z.object({
  status: z.enum([
    StockStatus.IN_STOCK,
    StockStatus.LOW,
    StockStatus.OUT,
    StockStatus.UNKNOWN,
  ]),
  quantity: z.number().int().min(0).nullable().optional(),
  pricePaise: z.number().int().min(1, 'Price must be positive paise').nullable().optional(),
});
export type UpdateInventoryItemDto = z.infer<typeof UpdateInventoryItemSchema>;

export const BulkUpdateInventorySchema = z.object({
  items: z.array(
    z.object({
      medicineId: z.string().uuid(),
      status: z.enum([
        StockStatus.IN_STOCK,
        StockStatus.LOW,
        StockStatus.OUT,
        StockStatus.UNKNOWN,
      ]),
      quantity: z.number().int().min(0).nullable().optional(),
      pricePaise: z.number().int().min(1).nullable().optional(),
    })
  ),
});
export type BulkUpdateInventoryDto = z.infer<typeof BulkUpdateInventorySchema>;

// ==========================================
// 6. Admin & Review Schemas
// ==========================================

export const PharmacyVerificationSchema = z.object({
  verifyStatus: z.enum([
    VerifyStatus.VERIFIED,
    VerifyStatus.REJECTED,
    VerifyStatus.SUSPENDED,
  ]),
  notes: z.string().optional(),
});
export type PharmacyVerificationDto = z.infer<typeof PharmacyVerificationSchema>;

export const ReviewTaskActionSchema = z.object({
  status: z.enum([
    ReviewStatus.APPROVED,
    ReviewStatus.REJECTED,
    ReviewStatus.NEEDS_INFO,
  ]),
  decisionNote: z.string().min(5, 'A clinical justification note is required'),
});
export type ReviewTaskActionDto = z.infer<typeof ReviewTaskActionSchema>;

// ==========================================
// 7. Inventory Upload Schemas
// ==========================================

export const InventoryCsvRowSchema = z.object({
  sku: z.string().optional(),
  brandName: z.string().min(1, 'Brand name is required'),
  genericName: z.string().optional(),
  strength: z.string().optional(),
  dosageForm: z.string().optional(),
  packSize: z.coerce.number().int().positive().optional(),
  mrpRupees: z.coerce.number().positive().optional(),
  sellingPriceRupees: z.coerce.number().positive(),
  quantity: z.coerce.number().int().min(0).default(0),
  stockStatus: z
    .enum([StockStatus.IN_STOCK, StockStatus.LOW, StockStatus.OUT])
    .default(StockStatus.IN_STOCK),
});
export type InventoryCsvRow = z.infer<typeof InventoryCsvRowSchema>;

export const ConfirmUploadSchema = z.object({
  uploadId: z.string().uuid(),
  confirmAmbiguous: z
    .array(
      z.object({
        rowNo: z.number().int(),
        medicineId: z.string().uuid(),
      })
    )
    .optional(),
});
export type ConfirmUploadDto = z.infer<typeof ConfirmUploadSchema>;

// ==========================================
// 8. Schemes Schemas
// ==========================================

export const SchemeQuerySchema = z.object({
  state: z.string().optional(),
  level: z.enum(['CENTRAL', 'STATE']).optional(),
});
export type SchemeQuery = z.infer<typeof SchemeQuerySchema>;

export const SchemeDetailSchema = z.object({
  id: z.number().int(),
  code: z.string(),
  level: z.enum(['CENTRAL', 'STATE']),
  state: z.string().nullable(),
  title: z.record(z.string()),
  summary: z.record(z.string()),
  benefits: z.record(z.string()).nullable(),
  steps: z.record(z.string()).nullable(),
  officialUrl: z.string().url(),
  lastVerifiedAt: z.string(),
  eligibilityItems: z.array(
    z.object({
      id: z.number().int(),
      text: z.record(z.string()),
      isChecklistOnly: z.boolean(),
    })
  ),
  documents: z.array(
    z.object({
      id: z.number().int(),
      name: z.record(z.string()),
      mandatory: z.boolean(),
    })
  ),
});
export type SchemeDetail = z.infer<typeof SchemeDetailSchema>;

// ==========================================
// 8B. Smart Medicine Basket Optimizer Schemas
// ==========================================

export const BasketOptimizeMode = {
  MIN_COST: 'MIN_COST',
  SINGLE_PHARMACY: 'SINGLE_PHARMACY',
  BALANCED: 'BALANCED',
} as const;
export type BasketOptimizeMode = (typeof BasketOptimizeMode)[keyof typeof BasketOptimizeMode];

export const BasketItemInputSchema = z.object({
  medicineId: z.string().uuid(),
  monthlyUnits: z.number().int().min(1).max(1000).default(30),
  allowTierB: z.boolean().default(true),
});
export type BasketItemInput = z.infer<typeof BasketItemInputSchema>;

export const BasketOptimizeRequestSchema = z.object({
  items: z.array(BasketItemInputSchema).min(1).max(20),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radius_m: z.number().min(500).max(50000).default(10000),
  mode: z
    .enum([
      BasketOptimizeMode.MIN_COST,
      BasketOptimizeMode.SINGLE_PHARMACY,
      BasketOptimizeMode.BALANCED,
    ])
    .default(BasketOptimizeMode.BALANCED),
  verifiedOnly: z.boolean().default(true),
});
export type BasketOptimizeRequestDto = z.infer<typeof BasketOptimizeRequestSchema>;

export interface BasketOptimizedLineItem {
  prescribedMedicineId: string;
  prescribedBrandName: string;
  prescribedMrpPaise: number;
  prescribedPackSize: number;
  monthlyUnits: number;
  prescribedPacksRequired: number;
  baselineMonthlyPaise: number;
  status: 'IN_STOCK_OPTIMIZED' | 'CATALOG_ONLY';
  recommendedMedicineId: string;
  recommendedBrandName: string;
  recommendedGenericLabel: string;
  recommendedIsPmbjp: boolean;
  recommendedIsGeneric: boolean;
  equivalenceTier: 'EXACT' | 'A' | 'B';
  requiresPharmacistConfirmation: boolean;
  reasons: string[];
  recommendedPackSize: number;
  recommendedPacksRequired: number;
  unitPackPricePaise: number;
  optimizedMonthlyPaise: number;
  monthlySavingsPaise: number;
  savingsPercentage: number;
  pharmacyId: string | null;
  pharmacyName: string | null;
  pharmacyKind: PharmacyKind | null;
  distanceMeters: number | null;
  stockStatus: StockStatus | null;
  freshnessBand: FreshnessBand | null;
}

export interface BasketPharmacyStop {
  pharmacyId: string;
  pharmacyName: string;
  kind: PharmacyKind;
  addressLine: string | null;
  pincode: string | null;
  phone: string | null;
  distanceMeters: number;
  verifyStatus: VerifyStatus;
  itemsCount: number;
  subtotalPaise: number;
  items: BasketOptimizedLineItem[];
}

export interface BasketOptimizeResponse {
  mode: BasketOptimizeMode;
  summary: {
    baselineMonthlyPaise: number;
    optimizedInStockMonthlyPaise: number;
    catalogBestMonthlyPaise: number;
    monthlySavingsPaise: number;
    annualSavingsPaise: number;
    savingsPercentage: number;
    coveredItemsCount: number;
    totalItemsCount: number;
    stopsCount: number;
    hasTierBSwaps: boolean;
  };
  pharmacyStops: BasketPharmacyStop[];
  lineItems: BasketOptimizedLineItem[];
  unstockedItems: BasketOptimizedLineItem[];
  clinicalNotice: string;
}

// ==========================================
// 9. Utility Functions (Zero-Float Guarantee)
// ==========================================

/**
 * Derives freshness band from last confirmed date.
 * Per plan §1 & §2.7 G3:
 * Fresh: <= 6 hours
 * Aging: 6 to 24 hours
 * Stale: > 24 hours (or null)
 */
export function computeFreshnessBand(lastConfirmedAt: Date | string | null | undefined): FreshnessBand {
  if (!lastConfirmedAt) return FreshnessBand.STALE;
  const confirmed = typeof lastConfirmedAt === 'string' ? new Date(lastConfirmedAt) : lastConfirmedAt;
  const ageMs = Date.now() - confirmed.getTime();
  const sixHoursMs = 6 * 60 * 60 * 1000;
  const twentyFourHoursMs = 24 * 60 * 60 * 1000;

  if (ageMs <= sixHoursMs) return FreshnessBand.FRESH;
  if (ageMs <= twentyFourHoursMs) return FreshnessBand.AGING;
  return FreshnessBand.STALE;
}

/**
 * Convert integer paise to Indian Rupee string formatting.
 * e.g., 1550 -> "15.50"
 */
export function paiseToRupees(paise: number): string {
  const isNegative = paise < 0;
  const absPaise = Math.abs(Math.round(paise));
  const rupees = Math.floor(absPaise / 100);
  const remainingPaise = absPaise % 100;
  const sign = isNegative ? '-' : '';
  return `${sign}${rupees}.${remainingPaise.toString().padStart(2, '0')}`;
}

/**
 * Convert rupee number or string into integer paise.
 * Avoids IEEE 754 float precision errors using string decomposition or round.
 * e.g. "15.50" -> 1550, 15.5 -> 1550
 */
export function rupeesToPaise(rupees: number | string): number {
  if (typeof rupees === 'number') {
    return Math.round(rupees * 100);
  }
  const clean = rupees.trim().replace(/^₹/, '');
  const isNegative = clean.startsWith('-');
  const unsigned = clean.replace(/^[+-]/, '');
  const parts = unsigned.split('.');
  const whole = parseInt(parts[0] || '0', 10);
  let fraction = 0;
  if (parts.length > 1 && parts[1]) {
    const fracStr = (parts[1] + '00').slice(0, 2);
    fraction = parseInt(fracStr, 10);
  }
  const paise = whole * 100 + fraction;
  return isNegative ? -paise : paise;
}
