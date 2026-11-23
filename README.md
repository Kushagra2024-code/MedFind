# 💊 MediFind

> **Hyperlocal Medicine Availability & Verified Generic Equivalence Platform for India**

MediFind connects citizens, verified local pharmacies, Jan Aushadhi Kendras, and clinical reviewers to guarantee access to affordable essential medicines with clinical safety, transparent pricing, and real-time inventory visibility.

---

## ⚡ Quick Start

### 1. Prerequisites
Before getting started, make sure you have the following installed:
- **Node.js**: `v20.x` LTS or later (`node -v`)
- **pnpm**: `v9.x` or later (`npm install -g pnpm` / `corepack enable`)
- **Docker & Docker Compose**: Docker v24+ with Compose v2+

### 2. Environment Setup
Clone the repository and copy the example environment configuration:
```bash
# Clone the repository
git clone https://github.com/medifind/medifind.git
cd medifind

# Copy environment variables template
cp .env.example .env
```
*(Optionally review `.env` and fill in API keys if testing AI or Cloud Storage)*

### 3. Start Database & Redis (Docker Compose)
Launch PostgreSQL (with PostGIS, trigram matching, unaccent, citext, and pgvector) and Redis:
```bash
docker compose up -d postgres redis
```
Verify containers are healthy:
```bash
docker compose ps
```

### 4. Install Dependencies
```bash
pnpm install
```

### 5. Run Migrations & Seed Data
```bash
pnpm db:migrate
pnpm db:seed
```

### 6. Start Development Servers
Run the full monorepo in parallel:
```bash
pnpm dev
```
- **Web App (PWA)**: [http://localhost:5173](http://localhost:5173)
- **API Server**: [http://localhost:3001](http://localhost:3001)
- **API Health Check**: [http://localhost:3001/health](http://localhost:3001/health)

---

## 🏗 Monorepo Structure

The repository is organised as a high-performance **pnpm workspace** adhering to modular monolith boundaries:

```
medifind/
├── apps/
│   ├── api/                  # Node.js + Express REST API (Auth, Search, Inventory, Reviews)
│   ├── web/                  # React 18 + Vite + Tailwind CSS + Leaflet (Citizen, Pharmacy, Admin PWA)
│   └── worker/               # Background task processing (pg-boss jobs, CSV ingestion, sync)
│
├── packages/
│   ├── config/               # Typed environment variables validation with Zod (@medifind/config)
│   ├── shared/               # Shared domain types, constants, and Zod validation schemas (@medifind/shared)
│   ├── db/                   # Prisma schema, migrations, PostGIS SQL queries, seeds (@medifind/db)
│   ├── equivalence-engine/   # Pure, deterministic medicine equivalence classification (@medifind/equivalence-engine)
│   └── ai/                   # Gemini LLM integration, OCR parsing, RAG retrieval (@medifind/ai)
│
├── docker/                   # Docker entrypoints & PostgreSQL extension initialization scripts
├── .github/workflows/        # CI (lint, typecheck, vitest, build) & Deploy workflows
├── docker-compose.yml        # Local development infrastructure orchestrator
└── MediFind_Implementation_Plan.md # Technical specification & architecture design document
```

---

## 🏛 Architecture Overview

MediFind uses a **modular monolith** architecture to avoid premature microservice complexity while maintaining strict domain encapsulation:

```mermaid
flowchart TD
    User["Citizen / Pharmacist / Admin"] -->|HTTPS / PWA| WebApp["apps/web (React 18 + Vite)"]
    WebApp -->|REST JSON API| API["apps/api (Node.js + Express)"]
    API -->|Deterministic Matching| EqEngine["packages/equivalence-engine"]
    API -->|RAG / OCR Structuring| AI["packages/ai (Gemini SDK)"]
    API -->|Queries & Spatial ST_DWithin| DB[(PostgreSQL 16 + PostGIS)]
    API -->|Cache & Rate Limit| Redis[(Redis 7)]
    API -->|Enqueue Jobs| Worker["apps/worker (pg-boss)"]
    Worker -->|Process Imports & Rules| DB
```

- **Database**: PostgreSQL 16 with **PostGIS** for spatial radius queries (`ST_DWithin`), `pg_trgm` for typo-tolerant medicine search, and `pgvector` for embedding similarity.
- **Queuing**: `pg-boss` queue on Postgres for CSV uploads, official catalog sync, and push notifications without requiring heavy broker infrastructure.
- **Cache**: In-process LRU with optional Redis for distributed rate limits and hot scheme lookups.
- **AI Integration**: Google Gemini Flash via `packages/ai` for prescription OCR transcription and conversational scheme assistance.

---

## 🛡️ Critical Clinical Safety Rules

Patient safety is the foundational invariant of MediFind. The system enforces strict clinical boundaries:

### 1. No LLM in the Medicine Equivalence Engine
- The clinical equivalence engine (`packages/equivalence-engine`) is **100% deterministic, pure TypeScript**.
- **Rule**: The equivalence engine must **never** import `@medifind/ai`, LangChain, OpenAI, Gemini, or any LLM/ML library.
- **Enforcement**: Automated CI boundary tests (`dependency-cruiser` & ESLint) fail immediately if an AI dependency is introduced into `packages/equivalence-engine`.

### 2. Clinical Equivalence Tiers & Citizen Visibility
Equivalence decisions are categorized into three explicit tiers:
- **Tier A (Exact Bio-Equivalent)**: Same active salt, exact strength, identical route, bio-equivalent form class, matching release profile, approved by a licensed clinical reviewer. Safe for direct generic substitution.
- **Tier B (Therapeutic Alternative)**: Same therapeutic class or salt variation with clinical parity rule. Requires pharmacist or doctor consultation before substitution. Displayed with an amber warning badge.
- **Tier C (Not Interchangeable / Clinically Inequivalent)**: Strength mismatch, route mismatch, different salt with no approved equivalence rule, or narrow therapeutic index (NTI) drug with unverified parameters.
- **Rule**: **Tier C alternatives are NEVER displayed to citizens as substitutes.** They are restricted to internal pharmacist / clinical reviewer audit tools only.

---

## 🧪 Testing & Quality Assurance

MediFind maintains comprehensive automated testing across all workspaces:

```bash
# Run all linter checks & architectural rules
pnpm lint

# Run TypeScript typechecks across all apps and packages
pnpm typecheck

# Run Vitest test suites (unit tests, equivalence rules, DB tests)
pnpm test

# Build all packages and applications for production
pnpm build
```

---

## 🐳 Docker Services Reference

| Service | Port | Description |
|---|---|---|
| `postgres` | `5432` | PostgreSQL 16 + PostGIS 3.4 + `pg_trgm` + `unaccent` + `citext` + `pgvector` |
| `redis` | `6379` | Redis 7 Alpine cache & rate limiter |
| `api` | `3001` | MediFind Express REST API backend |
| `worker` | — | Background task consumer process |

To run the complete production stack locally with Docker Compose:
```bash
docker compose up --build
```

---

## 📜 License
Private & Confidential — MediFind Project.
