import { z } from 'zod';
export declare const UserRole: {
    readonly CITIZEN: "CITIZEN";
    readonly PHARMACY_OWNER: "PHARMACY_OWNER";
    readonly PHARMACY_STAFF: "PHARMACY_STAFF";
    readonly CLINICAL_REVIEWER: "CLINICAL_REVIEWER";
    readonly ADMIN: "ADMIN";
};
export type UserRole = (typeof UserRole)[keyof typeof UserRole];
export declare const PharmacyKind: {
    readonly PARTNER: "PARTNER";
    readonly DIRECTORY: "DIRECTORY";
    readonly JAN_AUSHADHI_KENDRA: "JAN_AUSHADHI_KENDRA";
};
export type PharmacyKind = (typeof PharmacyKind)[keyof typeof PharmacyKind];
export declare const VerifyStatus: {
    readonly PENDING: "PENDING";
    readonly VERIFIED: "VERIFIED";
    readonly REJECTED: "REJECTED";
    readonly SUSPENDED: "SUSPENDED";
};
export type VerifyStatus = (typeof VerifyStatus)[keyof typeof VerifyStatus];
export declare const StockStatus: {
    readonly IN_STOCK: "IN_STOCK";
    readonly LOW: "LOW";
    readonly OUT: "OUT";
    readonly UNKNOWN: "UNKNOWN";
};
export type StockStatus = (typeof StockStatus)[keyof typeof StockStatus];
export declare const ReleaseProfile: {
    readonly IR: "IR";
    readonly SR: "SR";
    readonly ER: "ER";
    readonly XR: "XR";
    readonly CR: "CR";
    readonly MR: "MR";
    readonly DR: "DR";
    readonly EC: "EC";
    readonly ODT: "ODT";
    readonly UNSPECIFIED: "UNSPECIFIED";
};
export type ReleaseProfile = (typeof ReleaseProfile)[keyof typeof ReleaseProfile];
export declare const RouteAdmin: {
    readonly ORAL: "ORAL";
    readonly TOPICAL: "TOPICAL";
    readonly INJECTABLE_IV: "INJECTABLE_IV";
    readonly INJECTABLE_IM: "INJECTABLE_IM";
    readonly INJECTABLE_SC: "INJECTABLE_SC";
    readonly OPHTHALMIC: "OPHTHALMIC";
    readonly OTIC: "OTIC";
    readonly NASAL: "NASAL";
    readonly INHALATION: "INHALATION";
    readonly RECTAL: "RECTAL";
    readonly VAGINAL: "VAGINAL";
    readonly SUBLINGUAL: "SUBLINGUAL";
    readonly OTHER: "OTHER";
};
export type RouteAdmin = (typeof RouteAdmin)[keyof typeof RouteAdmin];
export declare const EquivTier: {
    readonly A: "A";
    readonly B: "B";
    readonly C: "C";
};
export type EquivTier = (typeof EquivTier)[keyof typeof EquivTier];
export declare const ReviewStatus: {
    readonly PENDING: "PENDING";
    readonly APPROVED: "APPROVED";
    readonly REJECTED: "REJECTED";
    readonly NEEDS_INFO: "NEEDS_INFO";
};
export type ReviewStatus = (typeof ReviewStatus)[keyof typeof ReviewStatus];
export declare const PriceSource: {
    readonly MRP_PUBLISHED: "MRP_PUBLISHED";
    readonly NPPA_CEILING: "NPPA_CEILING";
    readonly PMBJP_CATALOGUE: "PMBJP_CATALOGUE";
};
export type PriceSource = (typeof PriceSource)[keyof typeof PriceSource];
export declare const FreshnessBand: {
    readonly FRESH: "FRESH";
    readonly AGING: "AGING";
    readonly STALE: "STALE";
};
export type FreshnessBand = (typeof FreshnessBand)[keyof typeof FreshnessBand];
export declare const PerBasis: {
    readonly PER_UNIT: "PER_UNIT";
    readonly PER_5ML: "PER_5ML";
    readonly PER_ML: "PER_ML";
    readonly PER_GRAM: "PER_GRAM";
};
export type PerBasis = (typeof PerBasis)[keyof typeof PerBasis];
export declare const ExpressedAs: {
    readonly SALT: "SALT";
    readonly BASE: "BASE";
};
export type ExpressedAs = (typeof ExpressedAs)[keyof typeof ExpressedAs];
export declare const DataStatus: {
    readonly DRAFT: "DRAFT";
    readonly COMPLETE: "COMPLETE";
    readonly VERIFIED: "VERIFIED";
    readonly DEPRECATED: "DEPRECATED";
};
export type DataStatus = (typeof DataStatus)[keyof typeof DataStatus];
export declare const TrustLevel: {
    readonly OFFICIAL: "OFFICIAL";
    readonly PARTNER: "PARTNER";
    readonly CROWD: "CROWD";
    readonly DERIVED: "DERIVED";
};
export type TrustLevel = (typeof TrustLevel)[keyof typeof TrustLevel];
export declare const LocationSource: {
    readonly MANUAL_PIN: "MANUAL_PIN";
    readonly OSM: "OSM";
    readonly PMBJP_GEOCODED: "PMBJP_GEOCODED";
    readonly PINCODE_CENTROID: "PINCODE_CENTROID";
};
export type LocationSource = (typeof LocationSource)[keyof typeof LocationSource];
export declare const DocType: {
    readonly DRUG_LICENCE: "DRUG_LICENCE";
    readonly ID_PROOF: "ID_PROOF";
    readonly SHOP_PHOTO: "SHOP_PHOTO";
    readonly GST: "GST";
};
export type DocType = (typeof DocType)[keyof typeof DocType];
export declare const UpdateSource: {
    readonly MANUAL: "MANUAL";
    readonly CSV: "CSV";
    readonly API: "API";
};
export type UpdateSource = (typeof UpdateSource)[keyof typeof UpdateSource];
export declare const UploadStatus: {
    readonly QUEUED: "QUEUED";
    readonly PROCESSING: "PROCESSING";
    readonly NEEDS_REVIEW: "NEEDS_REVIEW";
    readonly COMMITTED: "COMMITTED";
    readonly FAILED: "FAILED";
    readonly DUPLICATE: "DUPLICATE";
};
export type UploadStatus = (typeof UploadStatus)[keyof typeof UploadStatus];
export declare const UploadRowState: {
    readonly MATCHED: "MATCHED";
    readonly AMBIGUOUS: "AMBIGUOUS";
    readonly REJECTED: "REJECTED";
    readonly COMMITTED: "COMMITTED";
};
export type UploadRowState = (typeof UploadRowState)[keyof typeof UploadRowState];
export declare const MatchMethod: {
    readonly SKU_MAP: "SKU_MAP";
    readonly EXACT: "EXACT";
    readonly FUZZY: "FUZZY";
    readonly MANUAL: "MANUAL";
};
export type MatchMethod = (typeof MatchMethod)[keyof typeof MatchMethod];
export declare const InputMode: {
    readonly TEXT: "TEXT";
    readonly VOICE: "VOICE";
    readonly OCR: "OCR";
    readonly BARCODE: "BARCODE";
};
export type InputMode = (typeof InputMode)[keyof typeof InputMode];
export declare const ReviewTaskKind: {
    readonly CLASS_APPROVAL: "CLASS_APPROVAL";
    readonly TIER_B_EDGE: "TIER_B_EDGE";
    readonly SALT_RULE: "SALT_RULE";
    readonly POLICY: "POLICY";
    readonly DATA_FIX: "DATA_FIX";
};
export type ReviewTaskKind = (typeof ReviewTaskKind)[keyof typeof ReviewTaskKind];
export declare const RegisterSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
    fullName: z.ZodString;
    role: z.ZodDefault<z.ZodEnum<["CITIZEN", "PHARMACY_OWNER", "PHARMACY_STAFF", "CLINICAL_REVIEWER", "ADMIN"]>>;
    language: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
    fullName: string;
    role: "CITIZEN" | "PHARMACY_OWNER" | "PHARMACY_STAFF" | "CLINICAL_REVIEWER" | "ADMIN";
    language: string;
}, {
    email: string;
    password: string;
    fullName: string;
    role?: "CITIZEN" | "PHARMACY_OWNER" | "PHARMACY_STAFF" | "CLINICAL_REVIEWER" | "ADMIN" | undefined;
    language?: string | undefined;
}>;
export type RegisterDto = z.infer<typeof RegisterSchema>;
export declare const LoginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
export type LoginDto = z.infer<typeof LoginSchema>;
export declare const RefreshTokenSchema: z.ZodObject<{
    refreshToken: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    refreshToken?: string | undefined;
}, {
    refreshToken?: string | undefined;
}>;
export type RefreshTokenDto = z.infer<typeof RefreshTokenSchema>;
export declare const GoogleAuthSchema: z.ZodObject<{
    idToken: z.ZodString;
}, "strip", z.ZodTypeAny, {
    idToken: string;
}, {
    idToken: string;
}>;
export type GoogleAuthDto = z.infer<typeof GoogleAuthSchema>;
export declare const AuthUserSchema: z.ZodObject<{
    id: z.ZodString;
    email: z.ZodString;
    fullName: z.ZodNullable<z.ZodString>;
    role: z.ZodEnum<["CITIZEN", "PHARMACY_OWNER", "PHARMACY_STAFF", "CLINICAL_REVIEWER", "ADMIN"]>;
    language: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    fullName: string | null;
    role: "CITIZEN" | "PHARMACY_OWNER" | "PHARMACY_STAFF" | "CLINICAL_REVIEWER" | "ADMIN";
    language: string;
    id: string;
}, {
    email: string;
    fullName: string | null;
    role: "CITIZEN" | "PHARMACY_OWNER" | "PHARMACY_STAFF" | "CLINICAL_REVIEWER" | "ADMIN";
    language: string;
    id: string;
}>;
export type AuthUser = z.infer<typeof AuthUserSchema>;
export declare const AuthResponseSchema: z.ZodObject<{
    user: z.ZodObject<{
        id: z.ZodString;
        email: z.ZodString;
        fullName: z.ZodNullable<z.ZodString>;
        role: z.ZodEnum<["CITIZEN", "PHARMACY_OWNER", "PHARMACY_STAFF", "CLINICAL_REVIEWER", "ADMIN"]>;
        language: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        email: string;
        fullName: string | null;
        role: "CITIZEN" | "PHARMACY_OWNER" | "PHARMACY_STAFF" | "CLINICAL_REVIEWER" | "ADMIN";
        language: string;
        id: string;
    }, {
        email: string;
        fullName: string | null;
        role: "CITIZEN" | "PHARMACY_OWNER" | "PHARMACY_STAFF" | "CLINICAL_REVIEWER" | "ADMIN";
        language: string;
        id: string;
    }>;
    accessToken: z.ZodString;
}, "strip", z.ZodTypeAny, {
    user: {
        email: string;
        fullName: string | null;
        role: "CITIZEN" | "PHARMACY_OWNER" | "PHARMACY_STAFF" | "CLINICAL_REVIEWER" | "ADMIN";
        language: string;
        id: string;
    };
    accessToken: string;
}, {
    user: {
        email: string;
        fullName: string | null;
        role: "CITIZEN" | "PHARMACY_OWNER" | "PHARMACY_STAFF" | "CLINICAL_REVIEWER" | "ADMIN";
        language: string;
        id: string;
    };
    accessToken: string;
}>;
export type AuthResponse = z.infer<typeof AuthResponseSchema>;
export interface JwtTokenPayload {
    userId: string;
    email: string;
    role: UserRole;
    language: string;
}
export declare const SearchMedicineQuerySchema: z.ZodObject<{
    q: z.ZodString;
    lat: z.ZodOptional<z.ZodNumber>;
    lng: z.ZodOptional<z.ZodNumber>;
    radius_m: z.ZodDefault<z.ZodNumber>;
    input_mode: z.ZodDefault<z.ZodEnum<["TEXT", "VOICE", "OCR", "BARCODE"]>>;
    lang: z.ZodDefault<z.ZodString>;
    page: z.ZodDefault<z.ZodNumber>;
    limit: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    q: string;
    radius_m: number;
    input_mode: "TEXT" | "VOICE" | "OCR" | "BARCODE";
    lang: string;
    page: number;
    limit: number;
    lat?: number | undefined;
    lng?: number | undefined;
}, {
    q: string;
    lat?: number | undefined;
    lng?: number | undefined;
    radius_m?: number | undefined;
    input_mode?: "TEXT" | "VOICE" | "OCR" | "BARCODE" | undefined;
    lang?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}>;
export type SearchMedicineQuery = z.infer<typeof SearchMedicineQuerySchema>;
export declare const MedicineCompositionItemSchema: z.ZodObject<{
    ingredientId: z.ZodNumber;
    ingredientName: z.ZodString;
    saltFormId: z.ZodNullable<z.ZodNumber>;
    saltName: z.ZodNullable<z.ZodString>;
    saltUnknown: z.ZodBoolean;
    strengthValue: z.ZodString;
    strengthUnit: z.ZodString;
    perBasis: z.ZodEnum<["PER_UNIT", "PER_5ML", "PER_ML", "PER_GRAM"]>;
    expressedAs: z.ZodEnum<["SALT", "BASE"]>;
}, "strip", z.ZodTypeAny, {
    ingredientId: number;
    ingredientName: string;
    saltFormId: number | null;
    saltName: string | null;
    saltUnknown: boolean;
    strengthValue: string;
    strengthUnit: string;
    perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
    expressedAs: "SALT" | "BASE";
}, {
    ingredientId: number;
    ingredientName: string;
    saltFormId: number | null;
    saltName: string | null;
    saltUnknown: boolean;
    strengthValue: string;
    strengthUnit: string;
    perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
    expressedAs: "SALT" | "BASE";
}>;
export type MedicineCompositionItem = z.infer<typeof MedicineCompositionItemSchema>;
export declare const MedicineDetailSchema: z.ZodObject<{
    id: z.ZodString;
    brandName: z.ZodString;
    isGeneric: z.ZodBoolean;
    manufacturerId: z.ZodNullable<z.ZodNumber>;
    manufacturerName: z.ZodNullable<z.ZodString>;
    dosageFormId: z.ZodNumber;
    dosageFormName: z.ZodString;
    formClass: z.ZodString;
    releaseProfile: z.ZodEnum<["IR", "SR", "ER", "XR", "CR", "MR", "DR", "EC", "ODT", "UNSPECIFIED"]>;
    route: z.ZodEnum<["ORAL", "TOPICAL", "INJECTABLE_IV", "INJECTABLE_IM", "INJECTABLE_SC", "OPHTHALMIC", "OTIC", "NASAL", "INHALATION", "RECTAL", "VAGINAL", "SUBLINGUAL", "OTHER"]>;
    packSize: z.ZodNullable<z.ZodNumber>;
    packUnit: z.ZodNullable<z.ZodString>;
    mrpPaise: z.ZodNullable<z.ZodNumber>;
    pmbjpDrugCode: z.ZodNullable<z.ZodString>;
    equivalenceKey: z.ZodNullable<z.ZodString>;
    classId: z.ZodNullable<z.ZodString>;
    dataStatus: z.ZodEnum<["DRAFT", "COMPLETE", "VERIFIED", "DEPRECATED"]>;
    compositions: z.ZodArray<z.ZodObject<{
        ingredientId: z.ZodNumber;
        ingredientName: z.ZodString;
        saltFormId: z.ZodNullable<z.ZodNumber>;
        saltName: z.ZodNullable<z.ZodString>;
        saltUnknown: z.ZodBoolean;
        strengthValue: z.ZodString;
        strengthUnit: z.ZodString;
        perBasis: z.ZodEnum<["PER_UNIT", "PER_5ML", "PER_ML", "PER_GRAM"]>;
        expressedAs: z.ZodEnum<["SALT", "BASE"]>;
    }, "strip", z.ZodTypeAny, {
        ingredientId: number;
        ingredientName: string;
        saltFormId: number | null;
        saltName: string | null;
        saltUnknown: boolean;
        strengthValue: string;
        strengthUnit: string;
        perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
        expressedAs: "SALT" | "BASE";
    }, {
        ingredientId: number;
        ingredientName: string;
        saltFormId: number | null;
        saltName: string | null;
        saltUnknown: boolean;
        strengthValue: string;
        strengthUnit: string;
        perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
        expressedAs: "SALT" | "BASE";
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    id: string;
    brandName: string;
    isGeneric: boolean;
    manufacturerId: number | null;
    manufacturerName: string | null;
    dosageFormId: number;
    dosageFormName: string;
    formClass: string;
    releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
    route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
    packSize: number | null;
    packUnit: string | null;
    mrpPaise: number | null;
    pmbjpDrugCode: string | null;
    equivalenceKey: string | null;
    classId: string | null;
    dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
    compositions: {
        ingredientId: number;
        ingredientName: string;
        saltFormId: number | null;
        saltName: string | null;
        saltUnknown: boolean;
        strengthValue: string;
        strengthUnit: string;
        perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
        expressedAs: "SALT" | "BASE";
    }[];
}, {
    id: string;
    brandName: string;
    isGeneric: boolean;
    manufacturerId: number | null;
    manufacturerName: string | null;
    dosageFormId: number;
    dosageFormName: string;
    formClass: string;
    releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
    route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
    packSize: number | null;
    packUnit: string | null;
    mrpPaise: number | null;
    pmbjpDrugCode: string | null;
    equivalenceKey: string | null;
    classId: string | null;
    dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
    compositions: {
        ingredientId: number;
        ingredientName: string;
        saltFormId: number | null;
        saltName: string | null;
        saltUnknown: boolean;
        strengthValue: string;
        strengthUnit: string;
        perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
        expressedAs: "SALT" | "BASE";
    }[];
}>;
export type MedicineDetail = z.infer<typeof MedicineDetailSchema>;
export declare const MedicineSearchItemSchema: z.ZodObject<{
    id: z.ZodString;
    brandName: z.ZodString;
    isGeneric: z.ZodBoolean;
    manufacturerName: z.ZodNullable<z.ZodString>;
    dosageFormName: z.ZodString;
    formClass: z.ZodString;
    releaseProfile: z.ZodString;
    route: z.ZodString;
    mrpPaise: z.ZodNullable<z.ZodNumber>;
    pmbjpDrugCode: z.ZodNullable<z.ZodString>;
    compositions: z.ZodArray<z.ZodObject<{
        ingredientName: z.ZodString;
        strengthValue: z.ZodString;
        strengthUnit: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ingredientName: string;
        strengthValue: string;
        strengthUnit: string;
    }, {
        ingredientName: string;
        strengthValue: string;
        strengthUnit: string;
    }>, "many">;
    similarityScore: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    id: string;
    brandName: string;
    isGeneric: boolean;
    manufacturerName: string | null;
    dosageFormName: string;
    formClass: string;
    releaseProfile: string;
    route: string;
    mrpPaise: number | null;
    pmbjpDrugCode: string | null;
    compositions: {
        ingredientName: string;
        strengthValue: string;
        strengthUnit: string;
    }[];
    similarityScore?: number | undefined;
}, {
    id: string;
    brandName: string;
    isGeneric: boolean;
    manufacturerName: string | null;
    dosageFormName: string;
    formClass: string;
    releaseProfile: string;
    route: string;
    mrpPaise: number | null;
    pmbjpDrugCode: string | null;
    compositions: {
        ingredientName: string;
        strengthValue: string;
        strengthUnit: string;
    }[];
    similarityScore?: number | undefined;
}>;
export type MedicineSearchItem = z.infer<typeof MedicineSearchItemSchema>;
export declare const AlternativesQuerySchema: z.ZodObject<{
    tier: z.ZodOptional<z.ZodEnum<["A", "B"]>>;
    inStockOnly: z.ZodOptional<z.ZodEffects<z.ZodString, boolean, string>>;
    lat: z.ZodOptional<z.ZodNumber>;
    lng: z.ZodOptional<z.ZodNumber>;
    radius_m: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    radius_m: number;
    lat?: number | undefined;
    lng?: number | undefined;
    tier?: "A" | "B" | undefined;
    inStockOnly?: boolean | undefined;
}, {
    lat?: number | undefined;
    lng?: number | undefined;
    radius_m?: number | undefined;
    tier?: "A" | "B" | undefined;
    inStockOnly?: string | undefined;
}>;
export type AlternativesQuery = z.infer<typeof AlternativesQuerySchema>;
export declare const AlternativeItemSchema: z.ZodObject<{
    medicine: z.ZodObject<{
        id: z.ZodString;
        brandName: z.ZodString;
        isGeneric: z.ZodBoolean;
        manufacturerId: z.ZodNullable<z.ZodNumber>;
        manufacturerName: z.ZodNullable<z.ZodString>;
        dosageFormId: z.ZodNumber;
        dosageFormName: z.ZodString;
        formClass: z.ZodString;
        releaseProfile: z.ZodEnum<["IR", "SR", "ER", "XR", "CR", "MR", "DR", "EC", "ODT", "UNSPECIFIED"]>;
        route: z.ZodEnum<["ORAL", "TOPICAL", "INJECTABLE_IV", "INJECTABLE_IM", "INJECTABLE_SC", "OPHTHALMIC", "OTIC", "NASAL", "INHALATION", "RECTAL", "VAGINAL", "SUBLINGUAL", "OTHER"]>;
        packSize: z.ZodNullable<z.ZodNumber>;
        packUnit: z.ZodNullable<z.ZodString>;
        mrpPaise: z.ZodNullable<z.ZodNumber>;
        pmbjpDrugCode: z.ZodNullable<z.ZodString>;
        equivalenceKey: z.ZodNullable<z.ZodString>;
        classId: z.ZodNullable<z.ZodString>;
        dataStatus: z.ZodEnum<["DRAFT", "COMPLETE", "VERIFIED", "DEPRECATED"]>;
        compositions: z.ZodArray<z.ZodObject<{
            ingredientId: z.ZodNumber;
            ingredientName: z.ZodString;
            saltFormId: z.ZodNullable<z.ZodNumber>;
            saltName: z.ZodNullable<z.ZodString>;
            saltUnknown: z.ZodBoolean;
            strengthValue: z.ZodString;
            strengthUnit: z.ZodString;
            perBasis: z.ZodEnum<["PER_UNIT", "PER_5ML", "PER_ML", "PER_GRAM"]>;
            expressedAs: z.ZodEnum<["SALT", "BASE"]>;
        }, "strip", z.ZodTypeAny, {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }, {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        id: string;
        brandName: string;
        isGeneric: boolean;
        manufacturerId: number | null;
        manufacturerName: string | null;
        dosageFormId: number;
        dosageFormName: string;
        formClass: string;
        releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
        route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
        packSize: number | null;
        packUnit: string | null;
        mrpPaise: number | null;
        pmbjpDrugCode: string | null;
        equivalenceKey: string | null;
        classId: string | null;
        dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
        compositions: {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }[];
    }, {
        id: string;
        brandName: string;
        isGeneric: boolean;
        manufacturerId: number | null;
        manufacturerName: string | null;
        dosageFormId: number;
        dosageFormName: string;
        formClass: string;
        releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
        route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
        packSize: number | null;
        packUnit: string | null;
        mrpPaise: number | null;
        pmbjpDrugCode: string | null;
        equivalenceKey: string | null;
        classId: string | null;
        dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
        compositions: {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }[];
    }>;
    tier: z.ZodEnum<["A", "B"]>;
    reasons: z.ZodArray<z.ZodString, "many">;
    ruleVersion: z.ZodNumber;
    isClassApproved: z.ZodBoolean;
    bestPricePaise: z.ZodNullable<z.ZodNumber>;
    bestPriceSource: z.ZodNullable<z.ZodEnum<["MRP_PUBLISHED", "NPPA_CEILING", "PMBJP_CATALOGUE", "STORE_REPORTED"]>>;
    savingsPaise: z.ZodNullable<z.ZodNumber>;
    savingsPercentage: z.ZodNullable<z.ZodNumber>;
    inStockPharmaciesCount: z.ZodDefault<z.ZodNumber>;
    explanation: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    tier: "A" | "B";
    medicine: {
        id: string;
        brandName: string;
        isGeneric: boolean;
        manufacturerId: number | null;
        manufacturerName: string | null;
        dosageFormId: number;
        dosageFormName: string;
        formClass: string;
        releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
        route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
        packSize: number | null;
        packUnit: string | null;
        mrpPaise: number | null;
        pmbjpDrugCode: string | null;
        equivalenceKey: string | null;
        classId: string | null;
        dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
        compositions: {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }[];
    };
    reasons: string[];
    ruleVersion: number;
    isClassApproved: boolean;
    bestPricePaise: number | null;
    bestPriceSource: "MRP_PUBLISHED" | "NPPA_CEILING" | "PMBJP_CATALOGUE" | "STORE_REPORTED" | null;
    savingsPaise: number | null;
    savingsPercentage: number | null;
    inStockPharmaciesCount: number;
    explanation?: string | undefined;
}, {
    tier: "A" | "B";
    medicine: {
        id: string;
        brandName: string;
        isGeneric: boolean;
        manufacturerId: number | null;
        manufacturerName: string | null;
        dosageFormId: number;
        dosageFormName: string;
        formClass: string;
        releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
        route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
        packSize: number | null;
        packUnit: string | null;
        mrpPaise: number | null;
        pmbjpDrugCode: string | null;
        equivalenceKey: string | null;
        classId: string | null;
        dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
        compositions: {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }[];
    };
    reasons: string[];
    ruleVersion: number;
    isClassApproved: boolean;
    bestPricePaise: number | null;
    bestPriceSource: "MRP_PUBLISHED" | "NPPA_CEILING" | "PMBJP_CATALOGUE" | "STORE_REPORTED" | null;
    savingsPaise: number | null;
    savingsPercentage: number | null;
    inStockPharmaciesCount?: number | undefined;
    explanation?: string | undefined;
}>;
export type AlternativeItem = z.infer<typeof AlternativeItemSchema>;
export declare const AlternativesResponseSchema: z.ZodObject<{
    reference: z.ZodObject<{
        id: z.ZodString;
        brandName: z.ZodString;
        isGeneric: z.ZodBoolean;
        manufacturerId: z.ZodNullable<z.ZodNumber>;
        manufacturerName: z.ZodNullable<z.ZodString>;
        dosageFormId: z.ZodNumber;
        dosageFormName: z.ZodString;
        formClass: z.ZodString;
        releaseProfile: z.ZodEnum<["IR", "SR", "ER", "XR", "CR", "MR", "DR", "EC", "ODT", "UNSPECIFIED"]>;
        route: z.ZodEnum<["ORAL", "TOPICAL", "INJECTABLE_IV", "INJECTABLE_IM", "INJECTABLE_SC", "OPHTHALMIC", "OTIC", "NASAL", "INHALATION", "RECTAL", "VAGINAL", "SUBLINGUAL", "OTHER"]>;
        packSize: z.ZodNullable<z.ZodNumber>;
        packUnit: z.ZodNullable<z.ZodString>;
        mrpPaise: z.ZodNullable<z.ZodNumber>;
        pmbjpDrugCode: z.ZodNullable<z.ZodString>;
        equivalenceKey: z.ZodNullable<z.ZodString>;
        classId: z.ZodNullable<z.ZodString>;
        dataStatus: z.ZodEnum<["DRAFT", "COMPLETE", "VERIFIED", "DEPRECATED"]>;
        compositions: z.ZodArray<z.ZodObject<{
            ingredientId: z.ZodNumber;
            ingredientName: z.ZodString;
            saltFormId: z.ZodNullable<z.ZodNumber>;
            saltName: z.ZodNullable<z.ZodString>;
            saltUnknown: z.ZodBoolean;
            strengthValue: z.ZodString;
            strengthUnit: z.ZodString;
            perBasis: z.ZodEnum<["PER_UNIT", "PER_5ML", "PER_ML", "PER_GRAM"]>;
            expressedAs: z.ZodEnum<["SALT", "BASE"]>;
        }, "strip", z.ZodTypeAny, {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }, {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        id: string;
        brandName: string;
        isGeneric: boolean;
        manufacturerId: number | null;
        manufacturerName: string | null;
        dosageFormId: number;
        dosageFormName: string;
        formClass: string;
        releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
        route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
        packSize: number | null;
        packUnit: string | null;
        mrpPaise: number | null;
        pmbjpDrugCode: string | null;
        equivalenceKey: string | null;
        classId: string | null;
        dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
        compositions: {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }[];
    }, {
        id: string;
        brandName: string;
        isGeneric: boolean;
        manufacturerId: number | null;
        manufacturerName: string | null;
        dosageFormId: number;
        dosageFormName: string;
        formClass: string;
        releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
        route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
        packSize: number | null;
        packUnit: string | null;
        mrpPaise: number | null;
        pmbjpDrugCode: string | null;
        equivalenceKey: string | null;
        classId: string | null;
        dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
        compositions: {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }[];
    }>;
    alternatives: z.ZodArray<z.ZodObject<{
        medicine: z.ZodObject<{
            id: z.ZodString;
            brandName: z.ZodString;
            isGeneric: z.ZodBoolean;
            manufacturerId: z.ZodNullable<z.ZodNumber>;
            manufacturerName: z.ZodNullable<z.ZodString>;
            dosageFormId: z.ZodNumber;
            dosageFormName: z.ZodString;
            formClass: z.ZodString;
            releaseProfile: z.ZodEnum<["IR", "SR", "ER", "XR", "CR", "MR", "DR", "EC", "ODT", "UNSPECIFIED"]>;
            route: z.ZodEnum<["ORAL", "TOPICAL", "INJECTABLE_IV", "INJECTABLE_IM", "INJECTABLE_SC", "OPHTHALMIC", "OTIC", "NASAL", "INHALATION", "RECTAL", "VAGINAL", "SUBLINGUAL", "OTHER"]>;
            packSize: z.ZodNullable<z.ZodNumber>;
            packUnit: z.ZodNullable<z.ZodString>;
            mrpPaise: z.ZodNullable<z.ZodNumber>;
            pmbjpDrugCode: z.ZodNullable<z.ZodString>;
            equivalenceKey: z.ZodNullable<z.ZodString>;
            classId: z.ZodNullable<z.ZodString>;
            dataStatus: z.ZodEnum<["DRAFT", "COMPLETE", "VERIFIED", "DEPRECATED"]>;
            compositions: z.ZodArray<z.ZodObject<{
                ingredientId: z.ZodNumber;
                ingredientName: z.ZodString;
                saltFormId: z.ZodNullable<z.ZodNumber>;
                saltName: z.ZodNullable<z.ZodString>;
                saltUnknown: z.ZodBoolean;
                strengthValue: z.ZodString;
                strengthUnit: z.ZodString;
                perBasis: z.ZodEnum<["PER_UNIT", "PER_5ML", "PER_ML", "PER_GRAM"]>;
                expressedAs: z.ZodEnum<["SALT", "BASE"]>;
            }, "strip", z.ZodTypeAny, {
                ingredientId: number;
                ingredientName: string;
                saltFormId: number | null;
                saltName: string | null;
                saltUnknown: boolean;
                strengthValue: string;
                strengthUnit: string;
                perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
                expressedAs: "SALT" | "BASE";
            }, {
                ingredientId: number;
                ingredientName: string;
                saltFormId: number | null;
                saltName: string | null;
                saltUnknown: boolean;
                strengthValue: string;
                strengthUnit: string;
                perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
                expressedAs: "SALT" | "BASE";
            }>, "many">;
        }, "strip", z.ZodTypeAny, {
            id: string;
            brandName: string;
            isGeneric: boolean;
            manufacturerId: number | null;
            manufacturerName: string | null;
            dosageFormId: number;
            dosageFormName: string;
            formClass: string;
            releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
            route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
            packSize: number | null;
            packUnit: string | null;
            mrpPaise: number | null;
            pmbjpDrugCode: string | null;
            equivalenceKey: string | null;
            classId: string | null;
            dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
            compositions: {
                ingredientId: number;
                ingredientName: string;
                saltFormId: number | null;
                saltName: string | null;
                saltUnknown: boolean;
                strengthValue: string;
                strengthUnit: string;
                perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
                expressedAs: "SALT" | "BASE";
            }[];
        }, {
            id: string;
            brandName: string;
            isGeneric: boolean;
            manufacturerId: number | null;
            manufacturerName: string | null;
            dosageFormId: number;
            dosageFormName: string;
            formClass: string;
            releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
            route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
            packSize: number | null;
            packUnit: string | null;
            mrpPaise: number | null;
            pmbjpDrugCode: string | null;
            equivalenceKey: string | null;
            classId: string | null;
            dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
            compositions: {
                ingredientId: number;
                ingredientName: string;
                saltFormId: number | null;
                saltName: string | null;
                saltUnknown: boolean;
                strengthValue: string;
                strengthUnit: string;
                perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
                expressedAs: "SALT" | "BASE";
            }[];
        }>;
        tier: z.ZodEnum<["A", "B"]>;
        reasons: z.ZodArray<z.ZodString, "many">;
        ruleVersion: z.ZodNumber;
        isClassApproved: z.ZodBoolean;
        bestPricePaise: z.ZodNullable<z.ZodNumber>;
        bestPriceSource: z.ZodNullable<z.ZodEnum<["MRP_PUBLISHED", "NPPA_CEILING", "PMBJP_CATALOGUE", "STORE_REPORTED"]>>;
        savingsPaise: z.ZodNullable<z.ZodNumber>;
        savingsPercentage: z.ZodNullable<z.ZodNumber>;
        inStockPharmaciesCount: z.ZodDefault<z.ZodNumber>;
        explanation: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        tier: "A" | "B";
        medicine: {
            id: string;
            brandName: string;
            isGeneric: boolean;
            manufacturerId: number | null;
            manufacturerName: string | null;
            dosageFormId: number;
            dosageFormName: string;
            formClass: string;
            releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
            route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
            packSize: number | null;
            packUnit: string | null;
            mrpPaise: number | null;
            pmbjpDrugCode: string | null;
            equivalenceKey: string | null;
            classId: string | null;
            dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
            compositions: {
                ingredientId: number;
                ingredientName: string;
                saltFormId: number | null;
                saltName: string | null;
                saltUnknown: boolean;
                strengthValue: string;
                strengthUnit: string;
                perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
                expressedAs: "SALT" | "BASE";
            }[];
        };
        reasons: string[];
        ruleVersion: number;
        isClassApproved: boolean;
        bestPricePaise: number | null;
        bestPriceSource: "MRP_PUBLISHED" | "NPPA_CEILING" | "PMBJP_CATALOGUE" | "STORE_REPORTED" | null;
        savingsPaise: number | null;
        savingsPercentage: number | null;
        inStockPharmaciesCount: number;
        explanation?: string | undefined;
    }, {
        tier: "A" | "B";
        medicine: {
            id: string;
            brandName: string;
            isGeneric: boolean;
            manufacturerId: number | null;
            manufacturerName: string | null;
            dosageFormId: number;
            dosageFormName: string;
            formClass: string;
            releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
            route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
            packSize: number | null;
            packUnit: string | null;
            mrpPaise: number | null;
            pmbjpDrugCode: string | null;
            equivalenceKey: string | null;
            classId: string | null;
            dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
            compositions: {
                ingredientId: number;
                ingredientName: string;
                saltFormId: number | null;
                saltName: string | null;
                saltUnknown: boolean;
                strengthValue: string;
                strengthUnit: string;
                perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
                expressedAs: "SALT" | "BASE";
            }[];
        };
        reasons: string[];
        ruleVersion: number;
        isClassApproved: boolean;
        bestPricePaise: number | null;
        bestPriceSource: "MRP_PUBLISHED" | "NPPA_CEILING" | "PMBJP_CATALOGUE" | "STORE_REPORTED" | null;
        savingsPaise: number | null;
        savingsPercentage: number | null;
        inStockPharmaciesCount?: number | undefined;
        explanation?: string | undefined;
    }>, "many">;
    total: z.ZodNumber;
    clinicalNotice: z.ZodString;
}, "strip", z.ZodTypeAny, {
    reference: {
        id: string;
        brandName: string;
        isGeneric: boolean;
        manufacturerId: number | null;
        manufacturerName: string | null;
        dosageFormId: number;
        dosageFormName: string;
        formClass: string;
        releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
        route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
        packSize: number | null;
        packUnit: string | null;
        mrpPaise: number | null;
        pmbjpDrugCode: string | null;
        equivalenceKey: string | null;
        classId: string | null;
        dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
        compositions: {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }[];
    };
    alternatives: {
        tier: "A" | "B";
        medicine: {
            id: string;
            brandName: string;
            isGeneric: boolean;
            manufacturerId: number | null;
            manufacturerName: string | null;
            dosageFormId: number;
            dosageFormName: string;
            formClass: string;
            releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
            route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
            packSize: number | null;
            packUnit: string | null;
            mrpPaise: number | null;
            pmbjpDrugCode: string | null;
            equivalenceKey: string | null;
            classId: string | null;
            dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
            compositions: {
                ingredientId: number;
                ingredientName: string;
                saltFormId: number | null;
                saltName: string | null;
                saltUnknown: boolean;
                strengthValue: string;
                strengthUnit: string;
                perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
                expressedAs: "SALT" | "BASE";
            }[];
        };
        reasons: string[];
        ruleVersion: number;
        isClassApproved: boolean;
        bestPricePaise: number | null;
        bestPriceSource: "MRP_PUBLISHED" | "NPPA_CEILING" | "PMBJP_CATALOGUE" | "STORE_REPORTED" | null;
        savingsPaise: number | null;
        savingsPercentage: number | null;
        inStockPharmaciesCount: number;
        explanation?: string | undefined;
    }[];
    total: number;
    clinicalNotice: string;
}, {
    reference: {
        id: string;
        brandName: string;
        isGeneric: boolean;
        manufacturerId: number | null;
        manufacturerName: string | null;
        dosageFormId: number;
        dosageFormName: string;
        formClass: string;
        releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
        route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
        packSize: number | null;
        packUnit: string | null;
        mrpPaise: number | null;
        pmbjpDrugCode: string | null;
        equivalenceKey: string | null;
        classId: string | null;
        dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
        compositions: {
            ingredientId: number;
            ingredientName: string;
            saltFormId: number | null;
            saltName: string | null;
            saltUnknown: boolean;
            strengthValue: string;
            strengthUnit: string;
            perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
            expressedAs: "SALT" | "BASE";
        }[];
    };
    alternatives: {
        tier: "A" | "B";
        medicine: {
            id: string;
            brandName: string;
            isGeneric: boolean;
            manufacturerId: number | null;
            manufacturerName: string | null;
            dosageFormId: number;
            dosageFormName: string;
            formClass: string;
            releaseProfile: "IR" | "SR" | "ER" | "XR" | "CR" | "MR" | "DR" | "EC" | "ODT" | "UNSPECIFIED";
            route: "ORAL" | "TOPICAL" | "INJECTABLE_IV" | "INJECTABLE_IM" | "INJECTABLE_SC" | "OPHTHALMIC" | "OTIC" | "NASAL" | "INHALATION" | "RECTAL" | "VAGINAL" | "SUBLINGUAL" | "OTHER";
            packSize: number | null;
            packUnit: string | null;
            mrpPaise: number | null;
            pmbjpDrugCode: string | null;
            equivalenceKey: string | null;
            classId: string | null;
            dataStatus: "VERIFIED" | "DRAFT" | "COMPLETE" | "DEPRECATED";
            compositions: {
                ingredientId: number;
                ingredientName: string;
                saltFormId: number | null;
                saltName: string | null;
                saltUnknown: boolean;
                strengthValue: string;
                strengthUnit: string;
                perBasis: "PER_UNIT" | "PER_5ML" | "PER_ML" | "PER_GRAM";
                expressedAs: "SALT" | "BASE";
            }[];
        };
        reasons: string[];
        ruleVersion: number;
        isClassApproved: boolean;
        bestPricePaise: number | null;
        bestPriceSource: "MRP_PUBLISHED" | "NPPA_CEILING" | "PMBJP_CATALOGUE" | "STORE_REPORTED" | null;
        savingsPaise: number | null;
        savingsPercentage: number | null;
        inStockPharmaciesCount?: number | undefined;
        explanation?: string | undefined;
    }[];
    total: number;
    clinicalNotice: string;
}>;
export type AlternativesResponse = z.infer<typeof AlternativesResponseSchema>;
export declare const RegisterPharmacySchema: z.ZodObject<{
    name: z.ZodString;
    kind: z.ZodDefault<z.ZodEnum<["PARTNER", "DIRECTORY", "JAN_AUSHADHI_KENDRA"]>>;
    addressLine: z.ZodString;
    pincode: z.ZodString;
    district: z.ZodString;
    state: z.ZodString;
    phone: z.ZodString;
    lat: z.ZodNumber;
    lng: z.ZodNumber;
    drugLicenceNo: z.ZodString;
    openingHours: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodTuple<[z.ZodString, z.ZodString], null>, "many">>>;
}, "strip", z.ZodTypeAny, {
    lat: number;
    lng: number;
    name: string;
    kind: "PARTNER" | "DIRECTORY" | "JAN_AUSHADHI_KENDRA";
    addressLine: string;
    pincode: string;
    district: string;
    state: string;
    phone: string;
    drugLicenceNo: string;
    openingHours?: Record<string, [string, string][]> | undefined;
}, {
    lat: number;
    lng: number;
    name: string;
    addressLine: string;
    pincode: string;
    district: string;
    state: string;
    phone: string;
    drugLicenceNo: string;
    kind?: "PARTNER" | "DIRECTORY" | "JAN_AUSHADHI_KENDRA" | undefined;
    openingHours?: Record<string, [string, string][]> | undefined;
}>;
export type RegisterPharmacyDto = z.infer<typeof RegisterPharmacySchema>;
export declare const NearbyPharmaciesQuerySchema: z.ZodObject<{
    medicineId: z.ZodString;
    lat: z.ZodNumber;
    lng: z.ZodNumber;
    radius_m: z.ZodDefault<z.ZodNumber>;
    openNow: z.ZodOptional<z.ZodEffects<z.ZodString, boolean, string>>;
    inStockOnly: z.ZodOptional<z.ZodEffects<z.ZodString, boolean, string>>;
    limit: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    lat: number;
    lng: number;
    radius_m: number;
    limit: number;
    medicineId: string;
    inStockOnly?: boolean | undefined;
    openNow?: boolean | undefined;
}, {
    lat: number;
    lng: number;
    medicineId: string;
    radius_m?: number | undefined;
    limit?: number | undefined;
    inStockOnly?: string | undefined;
    openNow?: string | undefined;
}>;
export type NearbyPharmaciesQuery = z.infer<typeof NearbyPharmaciesQuerySchema>;
export declare const PharmacyNearbyItemSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    kind: z.ZodEnum<["PARTNER", "DIRECTORY", "JAN_AUSHADHI_KENDRA"]>;
    addressLine: z.ZodNullable<z.ZodString>;
    pincode: z.ZodNullable<z.ZodString>;
    district: z.ZodNullable<z.ZodString>;
    state: z.ZodNullable<z.ZodString>;
    phone: z.ZodNullable<z.ZodString>;
    lat: z.ZodNumber;
    lng: z.ZodNumber;
    distanceMeters: z.ZodNumber;
    drugLicenceNo: z.ZodNullable<z.ZodString>;
    verifyStatus: z.ZodEnum<["PENDING", "VERIFIED", "REJECTED", "SUSPENDED"]>;
    stockStatus: z.ZodEnum<["IN_STOCK", "LOW", "OUT", "UNKNOWN"]>;
    quantity: z.ZodNullable<z.ZodNumber>;
    pricePaise: z.ZodNullable<z.ZodNumber>;
    lastConfirmedAt: z.ZodNullable<z.ZodString>;
    freshnessBand: z.ZodEnum<["FRESH", "AGING", "STALE"]>;
    openingHours: z.ZodNullable<z.ZodAny>;
    isPartner: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    id: string;
    lat: number;
    lng: number;
    name: string;
    kind: "PARTNER" | "DIRECTORY" | "JAN_AUSHADHI_KENDRA";
    addressLine: string | null;
    pincode: string | null;
    district: string | null;
    state: string | null;
    phone: string | null;
    drugLicenceNo: string | null;
    distanceMeters: number;
    verifyStatus: "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
    stockStatus: "IN_STOCK" | "LOW" | "OUT" | "UNKNOWN";
    quantity: number | null;
    pricePaise: number | null;
    lastConfirmedAt: string | null;
    freshnessBand: "FRESH" | "AGING" | "STALE";
    isPartner: boolean;
    openingHours?: any;
}, {
    id: string;
    lat: number;
    lng: number;
    name: string;
    kind: "PARTNER" | "DIRECTORY" | "JAN_AUSHADHI_KENDRA";
    addressLine: string | null;
    pincode: string | null;
    district: string | null;
    state: string | null;
    phone: string | null;
    drugLicenceNo: string | null;
    distanceMeters: number;
    verifyStatus: "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
    stockStatus: "IN_STOCK" | "LOW" | "OUT" | "UNKNOWN";
    quantity: number | null;
    pricePaise: number | null;
    lastConfirmedAt: string | null;
    freshnessBand: "FRESH" | "AGING" | "STALE";
    isPartner: boolean;
    openingHours?: any;
}>;
export type PharmacyNearbyItem = z.infer<typeof PharmacyNearbyItemSchema>;
export declare const UpdateInventoryItemSchema: z.ZodObject<{
    status: z.ZodEnum<["IN_STOCK", "LOW", "OUT", "UNKNOWN"]>;
    quantity: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    pricePaise: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    status: "IN_STOCK" | "LOW" | "OUT" | "UNKNOWN";
    quantity?: number | null | undefined;
    pricePaise?: number | null | undefined;
}, {
    status: "IN_STOCK" | "LOW" | "OUT" | "UNKNOWN";
    quantity?: number | null | undefined;
    pricePaise?: number | null | undefined;
}>;
export type UpdateInventoryItemDto = z.infer<typeof UpdateInventoryItemSchema>;
export declare const BulkUpdateInventorySchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        medicineId: z.ZodString;
        status: z.ZodEnum<["IN_STOCK", "LOW", "OUT", "UNKNOWN"]>;
        quantity: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        pricePaise: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    }, "strip", z.ZodTypeAny, {
        status: "IN_STOCK" | "LOW" | "OUT" | "UNKNOWN";
        medicineId: string;
        quantity?: number | null | undefined;
        pricePaise?: number | null | undefined;
    }, {
        status: "IN_STOCK" | "LOW" | "OUT" | "UNKNOWN";
        medicineId: string;
        quantity?: number | null | undefined;
        pricePaise?: number | null | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    items: {
        status: "IN_STOCK" | "LOW" | "OUT" | "UNKNOWN";
        medicineId: string;
        quantity?: number | null | undefined;
        pricePaise?: number | null | undefined;
    }[];
}, {
    items: {
        status: "IN_STOCK" | "LOW" | "OUT" | "UNKNOWN";
        medicineId: string;
        quantity?: number | null | undefined;
        pricePaise?: number | null | undefined;
    }[];
}>;
export type BulkUpdateInventoryDto = z.infer<typeof BulkUpdateInventorySchema>;
export declare const PharmacyVerificationSchema: z.ZodObject<{
    verifyStatus: z.ZodEnum<["VERIFIED", "REJECTED", "SUSPENDED"]>;
    notes: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    verifyStatus: "VERIFIED" | "REJECTED" | "SUSPENDED";
    notes?: string | undefined;
}, {
    verifyStatus: "VERIFIED" | "REJECTED" | "SUSPENDED";
    notes?: string | undefined;
}>;
export type PharmacyVerificationDto = z.infer<typeof PharmacyVerificationSchema>;
export declare const ReviewTaskActionSchema: z.ZodObject<{
    status: z.ZodEnum<["APPROVED", "REJECTED", "NEEDS_INFO"]>;
    decisionNote: z.ZodString;
}, "strip", z.ZodTypeAny, {
    status: "REJECTED" | "APPROVED" | "NEEDS_INFO";
    decisionNote: string;
}, {
    status: "REJECTED" | "APPROVED" | "NEEDS_INFO";
    decisionNote: string;
}>;
export type ReviewTaskActionDto = z.infer<typeof ReviewTaskActionSchema>;
export declare const InventoryCsvRowSchema: z.ZodObject<{
    sku: z.ZodOptional<z.ZodString>;
    brandName: z.ZodString;
    genericName: z.ZodOptional<z.ZodString>;
    strength: z.ZodOptional<z.ZodString>;
    dosageForm: z.ZodOptional<z.ZodString>;
    packSize: z.ZodOptional<z.ZodNumber>;
    mrpRupees: z.ZodOptional<z.ZodNumber>;
    sellingPriceRupees: z.ZodNumber;
    quantity: z.ZodDefault<z.ZodNumber>;
    stockStatus: z.ZodDefault<z.ZodEnum<["IN_STOCK", "LOW", "OUT"]>>;
}, "strip", z.ZodTypeAny, {
    brandName: string;
    stockStatus: "IN_STOCK" | "LOW" | "OUT";
    quantity: number;
    sellingPriceRupees: number;
    packSize?: number | undefined;
    sku?: string | undefined;
    genericName?: string | undefined;
    strength?: string | undefined;
    dosageForm?: string | undefined;
    mrpRupees?: number | undefined;
}, {
    brandName: string;
    sellingPriceRupees: number;
    packSize?: number | undefined;
    stockStatus?: "IN_STOCK" | "LOW" | "OUT" | undefined;
    quantity?: number | undefined;
    sku?: string | undefined;
    genericName?: string | undefined;
    strength?: string | undefined;
    dosageForm?: string | undefined;
    mrpRupees?: number | undefined;
}>;
export type InventoryCsvRow = z.infer<typeof InventoryCsvRowSchema>;
export declare const ConfirmUploadSchema: z.ZodObject<{
    uploadId: z.ZodString;
    confirmAmbiguous: z.ZodOptional<z.ZodArray<z.ZodObject<{
        rowNo: z.ZodNumber;
        medicineId: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        medicineId: string;
        rowNo: number;
    }, {
        medicineId: string;
        rowNo: number;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    uploadId: string;
    confirmAmbiguous?: {
        medicineId: string;
        rowNo: number;
    }[] | undefined;
}, {
    uploadId: string;
    confirmAmbiguous?: {
        medicineId: string;
        rowNo: number;
    }[] | undefined;
}>;
export type ConfirmUploadDto = z.infer<typeof ConfirmUploadSchema>;
export declare const SchemeQuerySchema: z.ZodObject<{
    state: z.ZodOptional<z.ZodString>;
    level: z.ZodOptional<z.ZodEnum<["CENTRAL", "STATE"]>>;
}, "strip", z.ZodTypeAny, {
    state?: string | undefined;
    level?: "CENTRAL" | "STATE" | undefined;
}, {
    state?: string | undefined;
    level?: "CENTRAL" | "STATE" | undefined;
}>;
export type SchemeQuery = z.infer<typeof SchemeQuerySchema>;
export declare const SchemeDetailSchema: z.ZodObject<{
    id: z.ZodNumber;
    code: z.ZodString;
    level: z.ZodEnum<["CENTRAL", "STATE"]>;
    state: z.ZodNullable<z.ZodString>;
    title: z.ZodRecord<z.ZodString, z.ZodString>;
    summary: z.ZodRecord<z.ZodString, z.ZodString>;
    benefits: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodString>>;
    steps: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodString>>;
    officialUrl: z.ZodString;
    lastVerifiedAt: z.ZodString;
    eligibilityItems: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        text: z.ZodRecord<z.ZodString, z.ZodString>;
        isChecklistOnly: z.ZodBoolean;
    }, "strip", z.ZodTypeAny, {
        id: number;
        text: Record<string, string>;
        isChecklistOnly: boolean;
    }, {
        id: number;
        text: Record<string, string>;
        isChecklistOnly: boolean;
    }>, "many">;
    documents: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        name: z.ZodRecord<z.ZodString, z.ZodString>;
        mandatory: z.ZodBoolean;
    }, "strip", z.ZodTypeAny, {
        id: number;
        name: Record<string, string>;
        mandatory: boolean;
    }, {
        id: number;
        name: Record<string, string>;
        mandatory: boolean;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    code: string;
    id: number;
    state: string | null;
    level: "CENTRAL" | "STATE";
    title: Record<string, string>;
    summary: Record<string, string>;
    benefits: Record<string, string> | null;
    steps: Record<string, string> | null;
    officialUrl: string;
    lastVerifiedAt: string;
    eligibilityItems: {
        id: number;
        text: Record<string, string>;
        isChecklistOnly: boolean;
    }[];
    documents: {
        id: number;
        name: Record<string, string>;
        mandatory: boolean;
    }[];
}, {
    code: string;
    id: number;
    state: string | null;
    level: "CENTRAL" | "STATE";
    title: Record<string, string>;
    summary: Record<string, string>;
    benefits: Record<string, string> | null;
    steps: Record<string, string> | null;
    officialUrl: string;
    lastVerifiedAt: string;
    eligibilityItems: {
        id: number;
        text: Record<string, string>;
        isChecklistOnly: boolean;
    }[];
    documents: {
        id: number;
        name: Record<string, string>;
        mandatory: boolean;
    }[];
}>;
export type SchemeDetail = z.infer<typeof SchemeDetailSchema>;
/**
 * Derives freshness band from last confirmed date.
 * Per plan §1 & §2.7 G3:
 * Fresh: <= 6 hours
 * Aging: 6 to 24 hours
 * Stale: > 24 hours (or null)
 */
export declare function computeFreshnessBand(lastConfirmedAt: Date | string | null | undefined): FreshnessBand;
/**
 * Convert integer paise to Indian Rupee string formatting.
 * e.g., 1550 -> "15.50"
 */
export declare function paiseToRupees(paise: number): string;
/**
 * Convert rupee number or string into integer paise.
 * Avoids IEEE 754 float precision errors using string decomposition or round.
 * e.g. "15.50" -> 1550, 15.5 -> 1550
 */
export declare function rupeesToPaise(rupees: number | string): number;
//# sourceMappingURL=index.d.ts.map