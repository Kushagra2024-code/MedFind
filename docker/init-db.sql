-- ==============================================================================
-- MediFind PostgreSQL Initialization Script
-- Enables required database extensions on container startup
-- ==============================================================================

-- 1. PostGIS: Geospatial indexing and distance calculations (ST_DWithin, geography)
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. pg_trgm: Trigram matching for fuzzy / typo-tolerant medicine search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 3. citext: Case-insensitive text types for emails, codes, and identifiers
CREATE EXTENSION IF NOT EXISTS citext;

-- 4. unaccent: Accent-removing dictionary for transliterated medicine names
CREATE EXTENSION IF NOT EXISTS unaccent;

-- 5. pgcrypto & uuid-ossp: Cryptographic functions and UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 6. pgvector: Vector embeddings for RAG retrieval (safely handled if image lacks it)
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS vector;
    RAISE NOTICE 'pgvector extension successfully loaded';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'pgvector extension not available in this PostgreSQL distribution, skipping';
END
$$;
