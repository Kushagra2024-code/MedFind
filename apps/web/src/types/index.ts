export type UserRole =
  | 'CITIZEN'
  | 'PHARMACY_OWNER'
  | 'PHARMACY_STAFF'
  | 'CLINICAL_REVIEWER'
  | 'ADMIN';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  pharmacyId?: string;
  registrationNumber?: string; // For pharmacists/reviewers
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export type EquivalenceTier = 'A' | 'B' | 'C';

export type EquivalenceReason =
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
  | 'CLASS_NOT_APPROVED'
  | 'SALT_RULE_APPLIES'
  | 'EXACT_MATCH_APPROVED';

export type FreshnessStatus = 'FRESH' | 'AGING' | 'STALE';

export type PriceSource = 'OFFICIAL' | 'STORE_REPORTED' | 'USER_CONFIRMED';

export interface MedicineIngredient {
  ingredientId: number;
  name: string;
  strength: string;
  unit: string;
  saltName?: string;
}

export interface Medicine {
  id: string;
  name: string;
  brandName?: string;
  genericName: string;
  manufacturer: string;
  dosageForm: string;
  strength: string;
  route: string;
  releaseProfile: string;
  isGeneric: boolean;
  isPmbjp: boolean;
  mrpPaise: number;
  compositionSummary: string;
  ingredients: MedicineIngredient[];
  classId?: string;
  hasSubstitutes?: boolean;
}

export interface MedicineAlternative {
  medicine: Medicine;
  tier: 'A' | 'B'; // NOTE: Tier C is strictly forbidden to be presented to citizens
  reasons: string[];
  pricePaise: number;
  savingsPercentage: number;
  isPmbjp: boolean;
  validatorName?: string;
}

export interface Pharmacy {
  id: string;
  name: string;
  address: string;
  pincode: string;
  lat: number;
  lng: number;
  distanceKm: number;
  phone: string;
  isPmbjp: boolean;
  isVerified: boolean;
  lastConfirmedAt: string;
  freshness: FreshnessStatus;
  inStock: boolean;
  availableStock?: number;
  pricePaise?: number;
}

export interface InventoryItem {
  id: string;
  medicineId: string;
  medicineName: string;
  brandName?: string;
  dosageForm: string;
  strength: string;
  inStock: boolean;
  quantity: number;
  pricePaise: number;
  mrpPaise: number;
  lastConfirmedAt: string;
  freshness: FreshnessStatus;
}

export interface UploadRowResult {
  rowNumber: number;
  rawText: string;
  parsedName: string;
  parsedStrength?: string;
  parsedPrice?: number;
  status: 'MATCHED' | 'AMBIGUOUS' | 'REJECTED';
  matchedMedicine?: Medicine;
  candidates?: Medicine[];
  rejectionReason?: string;
}

export interface InventoryUploadSummary {
  uploadId: string;
  totalRows: number;
  matchedCount: number;
  ambiguousCount: number;
  rejectedCount: number;
  rows: UploadRowResult[];
}

export interface ReviewTaskParameterComparison {
  parameterName: string;
  refValue: string;
  candValue: string;
  isMatch: boolean;
  note?: string;
}

export interface ReviewTask {
  id: string;
  taskType: 'TIER_B_CLASS' | 'SALT_INTERCHANGE' | 'NTI_REVIEW';
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  referenceMedicine: Medicine;
  candidateMedicine: Medicine;
  parameters: ReviewTaskParameterComparison[];
  reasons: string[];
  createdAt: string;
}

export interface PharmacyVerificationItem {
  id: string;
  pharmacyName: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  pincode: string;
  lat: number;
  lng: number;
  licenceNumber: string;
  licenceDocUrl: string;
  submittedAt: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  rejectionReason?: string;
}

export interface SchemeEligibilityItem {
  id: number;
  text: { en: string; hi: string };
  isChecklistOnly: boolean;
}

export interface SchemeDocumentItem {
  id: number;
  name: { en: string; hi: string };
  mandatory: boolean;
}

export interface Scheme {
  id: number;
  code: string;
  level: 'CENTRAL' | 'STATE';
  state?: string | null;
  title: { en: string; hi: string };
  summary: { en: string; hi: string };
  benefits: { en: string; hi: string };
  steps: { en: string; hi: string };
  officialUrl: string;
  lastVerifiedAt: string;
  eligibilityItems: SchemeEligibilityItem[];
  documents: SchemeDocumentItem[];
}

export interface BasketItem {
  medicine: Medicine;
  quantityPerDay: number;
  daysPerMonth: number;
  monthlyQuantity: number;
  alternative?: MedicineAlternative;
}

export interface ReservationRequest {
  id: string;
  medicineId: string;
  medicineName: string;
  pharmacyId: string;
  pharmacyName: string;
  quantity: number;
  holdUntil: string;
  status: 'REQUESTED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  createdAt: string;
}

export type BasketOptimizeMode = 'MIN_COST' | 'SINGLE_PHARMACY' | 'BALANCED';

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
  pharmacyKind: 'PARTNER' | 'DIRECTORY' | 'JAN_AUSHADHI_KENDRA' | null;
  distanceMeters: number | null;
  stockStatus: string | null;
  freshnessBand: FreshnessStatus | null;
}

export interface BasketPharmacyStop {
  pharmacyId: string;
  pharmacyName: string;
  kind: 'PARTNER' | 'DIRECTORY' | 'JAN_AUSHADHI_KENDRA';
  addressLine: string | null;
  pincode: string | null;
  phone: string | null;
  distanceMeters: number;
  verifyStatus: string;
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
