import crypto from 'node:crypto';
import { prisma } from '@medifind/db';
import { VerifyStatus } from '@medifind/shared';
import { enqueueJob } from '../../lib/queue.js';
import { AppError } from '../../middleware/errorHandler.js';
import type { CreateMedicineRequestInput, CreateReservationInput } from './requests.schema.js';

export interface FuzzedCoordinate {
  lat: number;
  lng: number;
}

/**
 * Fuzz coordinates by ~300-500 meters to protect citizen privacy.
 * Exact GPS coordinates are NEVER stored in persistent database logs.
 */
function fuzzCoordinates(lat: number, lng: number): FuzzedCoordinate {
  const latOffset = (Math.random() - 0.5) * 0.006;
  const lngOffset = ((Math.random() - 0.5) * 0.006) / Math.cos((lat * Math.PI) / 180);
  return {
    lat: Number((lat + latOffset).toFixed(5)),
    lng: Number((lng + lngOffset).toFixed(5)),
  };
}

export class RequestsService {
  /**
   * Persist and broadcast a missing medicine alert to verified pharmacies within radiusKm
   */
  async broadcastMissingMedicine(input: CreateMedicineRequestInput) {
    const fuzzed = fuzzCoordinates(input.lat, input.lng);
    const requestId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const radiusMeters = input.radiusKm * 1000;

    const countResult: Array<{ count: bigint }> = await prisma.$queryRaw`
      SELECT COUNT(*) as count
      FROM pharmacies
      WHERE verify_status = 'VERIFIED'
        AND deleted_at IS NULL
        AND location IS NOT NULL
        AND ST_DWithin(
          location,
          ST_SetSRID(ST_MakePoint(${fuzzed.lng}, ${fuzzed.lat}), 4326)::geography,
          ${radiusMeters}
        )
    `;
    const reachedPharmacies = Number(countResult[0]?.count ?? 0);

    await prisma.$transaction(async (tx) => {
      await tx.medicineRequest.create({
        data: {
          id: requestId,
          medicineId: input.medicineId ?? null,
          medicineName: input.medicineName,
          fuzzedLat: fuzzed.lat,
          fuzzedLng: fuzzed.lng,
          radiusKm: input.radiusKm,
          note: input.note ?? null,
          status: 'OPEN',
          reachedCount: reachedPharmacies,
          expiresAt,
        },
      });

      await tx.$executeRaw`
        UPDATE medicine_requests
        SET location = ST_SetSRID(ST_MakePoint(${fuzzed.lng}, ${fuzzed.lat}), 4326)::geography
        WHERE id = ${requestId}::uuid
      `;
    });

    void enqueueJob('requests.broadcast', {
      requestId,
      medicineName: input.medicineName,
      fuzzedLat: fuzzed.lat,
      fuzzedLng: fuzzed.lng,
      radiusMeters,
    });

    return {
      requestId,
      status: 'OPEN' as const,
      medicineName: input.medicineName,
      radiusKm: input.radiusKm,
      fuzzedOrigin: fuzzed,
      reachedPharmaciesCount: reachedPharmacies,
      expiresAt: expiresAt.toISOString(),
      privacyNote: 'Coordinates fuzzed by ~400m. Zero citizen PII stored or broadcasted.',
    };
  }

  /**
   * Persist a 3-hour non-binding medicine hold reservation
   */
  async createReservation(input: CreateReservationInput) {
    const holdHours = 3;
    const holdUntil = new Date(Date.now() + holdHours * 60 * 60 * 1000);
    const holdCode = `MF-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const pharmacy = await prisma.pharmacy.findFirst({
      where: { id: input.pharmacyId, deletedAt: null },
      select: { name: true, verifyStatus: true },
    });
    if (!pharmacy || pharmacy.verifyStatus !== VerifyStatus.VERIFIED) {
      throw new AppError('Verified active pharmacy not found', 404);
    }
    const pharmacyName = pharmacy.name;

    const reservation = await prisma.medicineReservation.create({
      data: {
        holdCode,
        pharmacyId: input.pharmacyId,
        medicineId: input.medicineId ?? null,
        medicineName: input.medicineName,
        quantity: input.quantity,
        patientName: input.patientName,
        patientPhone: input.patientPhone,
        status: 'REQUESTED',
        holdUntil,
      },
    });

    return {
      reservationId: reservation.id,
      holdCode: reservation.holdCode,
      status: reservation.status as 'REQUESTED',
      pharmacyId: reservation.pharmacyId,
      pharmacyName,
      medicineName: reservation.medicineName,
      quantity: reservation.quantity,
      holdUntil: reservation.holdUntil.toISOString(),
      policy: 'Non-binding reservation for 3 hours. No payment required up front.',
    };
  }

  /**
   * Query open missing-medicine broadcasts near a pharmacy via PostGIS
   */
  async getNearbyRequests(lat: number, lng: number, radiusKm = 5) {
    const radiusMeters = Math.min(Math.max(radiusKm, 0.5), 25) * 1000;
    const rows = await prisma.$queryRaw<
      Array<{
        id: string;
        medicine_name: string;
        distance_km: number;
        created_at: Date;
        expires_at: Date;
      }>
    >`
      SELECT
        id,
        medicine_name,
        ROUND((ST_Distance(location, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography) / 1000.0)::numeric, 2)::float8 AS distance_km,
        created_at,
        expires_at
      FROM medicine_requests
      WHERE status = 'OPEN'
        AND expires_at > NOW()
        AND location IS NOT NULL
        AND ST_DWithin(
          location,
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
          ${radiusMeters}
        )
      ORDER BY created_at DESC
      LIMIT 50
    `;

    const nowMs = Date.now();
    return rows.map((r) => ({
      id: r.id,
      medicineName: r.medicine_name,
      approxDistanceKm: r.distance_km,
      requestedAt: r.created_at.toISOString(),
      expiresInHours: Math.max(0, Number(((r.expires_at.getTime() - nowMs) / 3600000).toFixed(1))),
    }));
  }
}

export const requestsService = new RequestsService();
