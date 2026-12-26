-- Phase 2: Persistent tables for missing-medicine broadcasts and 3-hour store reservations
CREATE TABLE IF NOT EXISTS medicine_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id UUID,
  medicine_name TEXT NOT NULL,
  fuzzed_lat DOUBLE PRECISION NOT NULL,
  fuzzed_lng DOUBLE PRECISION NOT NULL,
  location geography(Point, 4326),
  radius_km DOUBLE PRECISION NOT NULL DEFAULT 2,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN',
  reached_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS medicine_requests_status_expires_idx
  ON medicine_requests (status, expires_at);

CREATE INDEX IF NOT EXISTS medicine_requests_location_gist_idx
  ON medicine_requests USING GIST (location);

CREATE TABLE IF NOT EXISTS medicine_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hold_code TEXT NOT NULL UNIQUE,
  pharmacy_id UUID NOT NULL,
  medicine_id UUID,
  medicine_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  patient_name TEXT NOT NULL,
  patient_phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REQUESTED',
  hold_until TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS medicine_reservations_pharmacy_status_idx
  ON medicine_reservations (pharmacy_id, status);
