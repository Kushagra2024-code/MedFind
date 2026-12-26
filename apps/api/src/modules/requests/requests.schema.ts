import { z } from 'zod';

export const createMedicineRequestSchema = z.object({
  medicineId: z.string().uuid().optional(),
  medicineName: z.string().min(2).max(200),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusKm: z.number().min(0.5).max(10).default(2),
  note: z.string().max(500).optional(),
});

export type CreateMedicineRequestInput = z.infer<typeof createMedicineRequestSchema>;

export const createReservationSchema = z.object({
  pharmacyId: z.string().uuid(),
  medicineId: z.string().uuid().optional(),
  medicineName: z.string().min(2),
  quantity: z.number().int().min(1).max(20).default(1),
  patientName: z.string().min(2).max(100),
  patientPhone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian 10-digit mobile number'),
});

export type CreateReservationInput = z.infer<typeof createReservationSchema>;

export const getNearbyRequestsQuerySchema = z.object({
  lat: z.coerce.number().min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90').default(26.8467),
  lng: z.coerce.number().min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180').default(80.9462),
  radius: z.coerce.number().min(0.5).max(25).default(5),
});
