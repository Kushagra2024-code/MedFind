-- Enable Required Postgres Extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE OR REPLACE FUNCTION immutable_unaccent(text)
  RETURNS text AS
$func$
SELECT public.unaccent('public.unaccent', $1);
$func$ LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT;

-- Enums
CREATE TYPE user_role AS ENUM ('CITIZEN', 'PHARMACY_OWNER', 'PHARMACY_STAFF', 'CLINICAL_REVIEWER', 'ADMIN');
CREATE TYPE pharmacy_kind AS ENUM ('PARTNER', 'DIRECTORY', 'JAN_AUSHADHI_KENDRA');
CREATE TYPE verify_status AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED');
CREATE TYPE stock_status AS ENUM ('IN_STOCK', 'LOW', 'OUT', 'UNKNOWN');
CREATE TYPE release_profile AS ENUM ('IR', 'SR', 'ER', 'XR', 'CR', 'MR', 'DR', 'EC', 'ODT', 'UNSPECIFIED');
CREATE TYPE route_admin AS ENUM ('ORAL', 'TOPICAL', 'INJECTABLE_IV', 'INJECTABLE_IM', 'INJECTABLE_SC', 'OPHTHALMIC', 'OTIC', 'NASAL', 'INHALATION', 'RECTAL', 'VAGINAL', 'SUBLINGUAL', 'OTHER');
CREATE TYPE equiv_tier AS ENUM ('A', 'B', 'C');
CREATE TYPE review_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'NEEDS_INFO');
CREATE TYPE price_source AS ENUM ('MRP_PUBLISHED', 'NPPA_CEILING', 'PMBJP_CATALOGUE');
CREATE TYPE location_source AS ENUM ('MANUAL_PIN', 'OSM', 'PMBJP_GEOCODED', 'PINCODE_CENTROID');
CREATE TYPE update_source AS ENUM ('MANUAL', 'CSV', 'API');
CREATE TYPE trust_level AS ENUM ('OFFICIAL', 'PARTNER', 'CROWD', 'DERIVED');
CREATE TYPE input_mode AS ENUM ('TEXT', 'VOICE', 'OCR', 'BARCODE');

-- Tables
CREATE TABLE manufacturers (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  name_norm text GENERATED ALWAYS AS (lower(immutable_unaccent(name))) STORED,
  country text DEFAULT 'IN',
  verified boolean NOT NULL DEFAULT false
);

CREATE TABLE ingredients (
  id serial PRIMARY KEY,
  inn_name text NOT NULL UNIQUE,
  inn_norm text GENERATED ALWAYS AS (lower(immutable_unaccent(inn_name))) STORED,
  atc_code text
);

CREATE TABLE salt_forms (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE dosage_forms (
  id serial PRIMARY KEY,
  name text NOT NULL UNIQUE,
  form_class text NOT NULL,
  strength_basis text NOT NULL
);

CREATE TABLE equivalence_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  equivalence_key text NOT NULL UNIQUE,
  status review_status NOT NULL DEFAULT 'PENDING',
  rule_version int NOT NULL,
  approved_by uuid,
  approved_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name text NOT NULL,
  is_generic boolean NOT NULL DEFAULT false,
  manufacturer_id int REFERENCES manufacturers(id),
  dosage_form_id int NOT NULL REFERENCES dosage_forms(id),
  release_profile release_profile NOT NULL DEFAULT 'UNSPECIFIED',
  route route_admin NOT NULL,
  pack_size int,
  pack_unit text,
  mrp_paise int CHECK (mrp_paise > 0),
  pmbjp_drug_code text UNIQUE,
  equivalence_key text,
  class_id uuid REFERENCES equivalence_classes(id),
  data_status text NOT NULL DEFAULT 'DRAFT' CHECK (data_status IN ('DRAFT', 'COMPLETE', 'VERIFIED', 'DEPRECATED')),
  source_id int,
  search_text text,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE medicine_compositions (
  id bigserial PRIMARY KEY,
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  ingredient_id int NOT NULL REFERENCES ingredients(id),
  salt_form_id int REFERENCES salt_forms(id),
  salt_unknown boolean NOT NULL DEFAULT false,
  strength_value numeric(12, 4) NOT NULL CHECK (strength_value > 0),
  strength_unit text NOT NULL CHECK (strength_unit IN ('mg', 'mcg', 'g', 'IU', 'ml', '%', 'mEq', 'mmol')),
  per_basis text NOT NULL DEFAULT 'PER_UNIT',
  expressed_as text NOT NULL DEFAULT 'SALT' CHECK (expressed_as IN ('SALT', 'BASE')),
  UNIQUE (medicine_id, ingredient_id)
);

CREATE TABLE medicine_aliases (
  id bigserial PRIMARY KEY,
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  alias text NOT NULL,
  lang text NOT NULL DEFAULT 'en'
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE,
  password_hash text,
  google_sub text UNIQUE,
  full_name text,
  role user_role NOT NULL DEFAULT 'CITIZEN',
  language text NOT NULL DEFAULT 'en',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

ALTER TABLE equivalence_classes
  ADD CONSTRAINT fk_equiv_approver FOREIGN KEY (approved_by) REFERENCES users(id);

CREATE TABLE ingredient_policies (
  id serial PRIMARY KEY,
  ingredient_id int NOT NULL REFERENCES ingredients(id),
  nti boolean NOT NULL DEFAULT false,
  never_interchange boolean NOT NULL DEFAULT false,
  require_same_manufacturer boolean NOT NULL DEFAULT false,
  note text,
  approved_by uuid NOT NULL REFERENCES users(id),
  approved_at timestamptz NOT NULL DEFAULT now(),
  rule_version int NOT NULL,
  UNIQUE (ingredient_id, rule_version)
);

CREATE TABLE salt_interchange_rules (
  id serial PRIMARY KEY,
  ingredient_id int NOT NULL REFERENCES ingredients(id),
  salt_from_id int NOT NULL REFERENCES salt_forms(id),
  salt_to_id int NOT NULL REFERENCES salt_forms(id),
  max_tier equiv_tier NOT NULL DEFAULT 'B',
  approved_by uuid NOT NULL REFERENCES users(id),
  approved_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ingredient_id, salt_from_id, salt_to_id)
);

CREATE TABLE alternative_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES medicines(id),
  target_id uuid NOT NULL REFERENCES medicines(id),
  tier equiv_tier NOT NULL CHECK (tier IN ('A', 'B')),
  reason_codes text[] NOT NULL,
  rule_version int NOT NULL,
  status review_status NOT NULL DEFAULT 'PENDING',
  approved_by uuid REFERENCES users(id),
  approved_at timestamptz,
  CHECK (source_id <> target_id),
  UNIQUE (source_id, target_id)
);

CREATE TABLE equivalence_decisions (
  id bigserial PRIMARY KEY,
  reference_id uuid NOT NULL,
  candidate_id uuid NOT NULL,
  tier equiv_tier NOT NULL,
  reason_codes text[] NOT NULL,
  rule_version int NOT NULL,
  input_hash text NOT NULL,
  engine_version text NOT NULL,
  decided_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE review_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('CLASS_APPROVAL', 'TIER_B_EDGE', 'SALT_RULE', 'POLICY', 'DATA_FIX')),
  ref_id text NOT NULL,
  status review_status NOT NULL DEFAULT 'PENDING',
  assigned_to uuid REFERENCES users(id),
  decision_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);

CREATE TABLE refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  used_at timestamptz,
  revoked_at timestamptz,
  expires_at timestamptz NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE pharmacies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind pharmacy_kind NOT NULL DEFAULT 'PARTNER',
  name text NOT NULL,
  address_line text,
  pincode text,
  district text,
  state text,
  phone text,
  location geography(Point, 4326),
  location_source location_source NOT NULL DEFAULT 'MANUAL_PIN',
  opening_hours jsonb,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  drug_licence_no text,
  verify_status verify_status NOT NULL DEFAULT 'PENDING',
  verified_at timestamptz,
  verified_by uuid REFERENCES users(id),
  external_ref text,
  source_id int,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE pharmacy_members (
  pharmacy_id uuid REFERENCES pharmacies(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  member_role text NOT NULL CHECK (member_role IN ('OWNER', 'STAFF')),
  PRIMARY KEY (pharmacy_id, user_id)
);

CREATE TABLE pharmacy_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id uuid NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  doc_type text NOT NULL CHECK (doc_type IN ('DRUG_LICENCE', 'ID_PROOF', 'SHOP_PHOTO', 'GST')),
  storage_key text NOT NULL,
  sha256 text NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id uuid NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  medicine_id uuid NOT NULL REFERENCES medicines(id),
  status stock_status NOT NULL DEFAULT 'UNKNOWN',
  quantity int CHECK (quantity >= 0),
  price_paise int CHECK (price_paise > 0),
  last_confirmed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES users(id),
  update_source update_source NOT NULL DEFAULT 'MANUAL',
  UNIQUE (pharmacy_id, medicine_id)
);

CREATE TABLE inventory_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id uuid NOT NULL REFERENCES pharmacies(id),
  uploaded_by uuid NOT NULL REFERENCES users(id),
  file_sha256 text NOT NULL,
  storage_key text NOT NULL,
  status text NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'PROCESSING', 'NEEDS_REVIEW', 'COMMITTED', 'FAILED', 'DUPLICATE')),
  total_rows int,
  matched_rows int,
  ambiguous_rows int,
  rejected_rows int,
  created_at timestamptz NOT NULL DEFAULT now(),
  committed_at timestamptz,
  UNIQUE (pharmacy_id, file_sha256)
);

CREATE TABLE inventory_upload_rows (
  id bigserial PRIMARY KEY,
  upload_id uuid NOT NULL REFERENCES inventory_uploads(id) ON DELETE CASCADE,
  row_no int NOT NULL,
  raw jsonb NOT NULL,
  medicine_id uuid REFERENCES medicines(id),
  match_method text CHECK (match_method IN ('SKU_MAP', 'EXACT', 'FUZZY', 'MANUAL')),
  match_score numeric(4, 3),
  state text NOT NULL CHECK (state IN ('MATCHED', 'AMBIGUOUS', 'REJECTED', 'COMMITTED')),
  error_codes text[]
);

CREATE TABLE pharmacy_sku_map (
  pharmacy_id uuid REFERENCES pharmacies(id) ON DELETE CASCADE,
  external_sku text NOT NULL,
  medicine_id uuid NOT NULL REFERENCES medicines(id),
  PRIMARY KEY (pharmacy_id, external_sku)
);

CREATE TABLE data_sources (
  id serial PRIMARY KEY,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  url text,
  licence_note text,
  trust_level trust_level NOT NULL
);

CREATE TABLE import_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id int NOT NULL REFERENCES data_sources(id),
  source_version text,
  file_sha256 text,
  row_count int,
  imported_by uuid REFERENCES users(id),
  imported_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE official_prices (
  id bigserial PRIMARY KEY,
  medicine_id uuid NOT NULL REFERENCES medicines(id),
  price_kind price_source NOT NULL,
  price_paise int NOT NULL CHECK (price_paise > 0),
  per_pack text,
  effective_from date,
  batch_id uuid NOT NULL REFERENCES import_batches(id),
  is_current boolean NOT NULL DEFAULT true
);

CREATE TABLE search_logs (
  id bigserial PRIMARY KEY,
  q_norm text NOT NULL,
  input_mode input_mode NOT NULL,
  resolved_medicine_id uuid,
  result_count int NOT NULL,
  lang text,
  approx_cell text,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY,
  actor_id uuid,
  actor_role user_role,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text NOT NULL,
  before jsonb,
  after jsonb,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ====================================================
-- GIN Trigram & GiST Geospatial Indexes
-- ====================================================

CREATE INDEX IF NOT EXISTS medicines_brand_trgm ON medicines USING gin (lower(brand_name) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS medicines_search_trgm ON medicines USING gin (search_text gin_trgm_ops);
CREATE INDEX IF NOT EXISTS medicines_eqkey ON medicines (equivalence_key) WHERE equivalence_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS medicines_class ON medicines (class_id);
CREATE INDEX IF NOT EXISTS comp_ingredient ON medicine_compositions (ingredient_id);
CREATE INDEX IF NOT EXISTS alias_trgm ON medicine_aliases USING gin (lower(alias) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS altmap_source ON alternative_mappings (source_id, tier);
CREATE INDEX IF NOT EXISTS rt_user ON refresh_tokens (user_id, family_id);
CREATE INDEX IF NOT EXISTS pharmacies_loc_gist ON pharmacies USING gist (location);
CREATE INDEX IF NOT EXISTS pharmacies_kind_ver ON pharmacies (kind, verify_status);
CREATE INDEX IF NOT EXISTS inv_med_instock ON inventory_items (medicine_id, last_confirmed_at DESC) WHERE status IN ('IN_STOCK', 'LOW');
CREATE INDEX IF NOT EXISTS op_med_current ON official_prices (medicine_id, price_kind) WHERE is_current;
CREATE INDEX IF NOT EXISTS sl_time ON search_logs (created_at);
