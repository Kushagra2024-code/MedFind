-- Clean up any pre-existing orphaned reservation rows without a matching pharmacy
DELETE FROM "medicine_reservations" mr
WHERE NOT EXISTS (
  SELECT 1 FROM "pharmacies" p WHERE p."id" = mr."pharmacy_id"
);

-- Add foreign key linking medicine_reservations.pharmacy_id to pharmacies(id)
ALTER TABLE "medicine_reservations"
ADD CONSTRAINT "medicine_reservations_pharmacy_id_fkey"
FOREIGN KEY ("pharmacy_id") REFERENCES "pharmacies"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- Indexes to support scheduled retention.purge queries
CREATE INDEX IF NOT EXISTS "medicine_requests_expires_at_idx" ON "medicine_requests"("expires_at");
CREATE INDEX IF NOT EXISTS "medicine_reservations_hold_until_idx" ON "medicine_reservations"("hold_until");
