import { Prisma, PrismaClient } from '@prisma/client';
import { PharmacyKind, StockStatus, VerifyStatus } from '@medifind/shared';

export interface NearbyPharmacyRow {
  id: string;
  name: string;
  kind: PharmacyKind;
  address_line: string | null;
  pincode: string | null;
  district: string | null;
  state: string | null;
  phone: string | null;
  lat: number;
  lng: number;
  distance_meters: number;
  drug_licence_no: string | null;
  verify_status: VerifyStatus;
  stock_status: StockStatus;
  quantity: number | null;
  price_paise: number | null;
  last_confirmed_at: Date | null;
  opening_hours: unknown;
  is_partner: boolean;
}

export interface NearbyPharmacyParams {
  medicineId?: string;
  lat: number;
  lng: number;
  radiusMeters?: number;
  inStockOnly?: boolean;
  limit?: number;
}

/**
 * Executes high-performance spatial query using PostGIS ST_DWithin and ST_Distance
 * Returns verified pharmacies and Jan Aushadhi Kendras within radius stocking the medicine.
 */
export async function findNearbyPharmaciesWithStock(
  prismaClient: PrismaClient,
  params: NearbyPharmacyParams
): Promise<NearbyPharmacyRow[]> {
  const {
    medicineId,
    lat,
    lng,
    radiusMeters = 3000,
    inStockOnly = false,
    limit = 20,
  } = params;

  const medicineJoinFilter = medicineId
    ? Prisma.sql`AND i.medicine_id = ${medicineId}::uuid`
    : Prisma.sql`AND FALSE`;

  const stockFilter = inStockOnly && medicineId
    ? Prisma.sql`AND i.status IN ('IN_STOCK', 'LOW')`
    : Prisma.empty;

  const query = Prisma.sql`
    SELECT
      p.id,
      p.name,
      p.kind,
      p.address_line,
      p.pincode,
      p.district,
      p.state,
      p.phone,
      ST_Y(p.location::geometry) AS lat,
      ST_X(p.location::geometry) AS lng,
      ROUND(ST_Distance(p.location, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography))::integer AS distance_meters,
      p.drug_licence_no,
      p.verify_status,
      COALESCE(i.status, 'UNKNOWN') AS stock_status,
      i.quantity,
      i.price_paise,
      i.last_confirmed_at,
      p.opening_hours,
      (p.kind = 'PARTNER') AS is_partner
    FROM pharmacies p
    LEFT JOIN inventory_items i
      ON i.pharmacy_id = p.id
      ${medicineJoinFilter}
    WHERE
      p.deleted_at IS NULL
      AND p.verify_status = 'VERIFIED'
      AND p.location IS NOT NULL
      AND ST_DWithin(
        p.location,
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
        ${radiusMeters}
      )
      ${stockFilter}
    ORDER BY
      distance_meters ASC
    LIMIT ${limit};
  `;

  return prismaClient.$queryRaw<NearbyPharmacyRow[]>(query);
}
