# 💊 MediFind

> **Hyperlocal Medicine Affordability, Availability & Verified Generic Equivalence Platform for India**

MediFind connects citizens, verified local pharmacies, Jan Aushadhi Kendras (PMBJP), and clinical reviewers to help patients find clinically verified generic alternatives, optimize multi-medicine monthly baskets, and check real-time nearby stock.

---

## 🌐 Live Deployment

| Component | Platform | Live URL |
| :--- | :--- | :--- |
| **Web App (PWA)** | Vercel | [https://medfind-9ged.vercel.app](https://medfind-9ged.vercel.app) |
| **Live Demo Search** | Vercel | [https://medfind-9ged.vercel.app/?q=Metformin+500](https://medfind-9ged.vercel.app/?q=Metformin+500) |
| **REST API** | Render | [https://medfind-4k8s.onrender.com](https://medfind-4k8s.onrender.com) |
| **API Health Check** | Render | [https://medfind-4k8s.onrender.com/api/health](https://medfind-4k8s.onrender.com/api/health) |
| **Database** | Neon | Serverless PostgreSQL + PostGIS (`aws-us-east-2`) |
| **Source Code** | GitHub | [https://github.com/Kushagra2024-code/MedFind](https://github.com/Kushagra2024-code/MedFind) |

---

## ✨ Core Features

### Citizen Experience
- **Fuzzy Medicine Search:** Typo-tolerant lookup over brand names, active salts, and PMBJP equivalents powered by PostgreSQL `pg_trgm` and `unaccent`.
- **Verified Generic Equivalence Engine:** Deterministic clinical matching across salt, strength, dosage form, route, release profile, and NTI rules.
- **Smart Medicine Basket Optimizer (`/basket`):** Optimizes multi-medicine monthly prescriptions across live nearby pharmacy stock using `MIN_COST`, `BALANCED`, and `SINGLE_PHARMACY` modes.
- **Nearby Pharmacies & Jan Aushadhi Map (`/nearby`):** Interactive Leaflet map backed by PostGIS (`ST_DWithin`) spatial queries.
- **Reservations & Missing Medicine Broadcast:** Place 3-hour non-binding medicine holds or broadcast out-of-stock requests with privacy-fuzzed coordinates.
- **Strip / Prescription Extraction:** Multimodal prescription & blister-strip extraction with mandatory citizen confirmation before adding items to a basket.
- **Bilingual AI Assistant (`en` / `hi`):** Database-grounded RAG chat (`POST /api/ai/chat`) with source citations, prompt-injection protection, pre-LLM PII/PHI redaction, and bilingual numeral/salt verification (`POST /api/ai/explain`).
- **Government Healthcare Schemes (`/schemes`):** Eligibility guidance and details for **PMBJP** and **Ayushman Bharat PM-JAY**.

### Pharmacy, Clinical Reviewer & Admin Portals
- **Pharmacy Inventory & CSV Upload:** Live stock/price updates and bulk CSV catalog upload with matched/rejected row validation.
- **Clinical Reviewer Console:** Versioned equivalence review decisions and provenance tracking.
- **Admin Console:** Pharmacy licence verification queue and audit logging.

---

## 🛡️ Critical Clinical Safety Rules

Patient safety is the foundational invariant of MediFind:

1. **Zero LLM in the Equivalence Engine (`packages/equivalence-engine`)**
   - Equivalence classification is 100% deterministic pure TypeScript.
   - `packages/equivalence-engine` never imports `@medifind/ai` or any LLM library (enforced via automated CI lint/boundary checks).
2. **Strict Tier C Isolation**
   - **Tier A (Exact Bio-Equivalent):** Identical active salt, normalized strength, route, bio-equivalent form class, and release profile with active reviewer approval.
   - **Tier B (Therapeutic Alternative):** Clinically similar alternative or NTI drug requiring pharmacist/doctor confirmation (displayed with warning badge).
   - **Tier C (Not Interchangeable):** Strength/route/salt mismatch or missing critical attributes. **Tier C alternatives are NEVER displayed to citizens.**
3. **AI Clinical Guardrails**
   - Refuses medical diagnosis, treatment advice, or dosage modification queries.
   - Masks sensitive PII/PHI (phone, Aadhaar, ABHA/PM-JAY IDs, PAN, email, patient/doctor headers) before upstream LLM calls.

---

## 🏗 Architecture & Monorepo Structure

```mermaid
flowchart TD
    User["Citizen / Pharmacist / Reviewer / Admin"] -->|HTTPS / PWA| WebApp["apps/web (Vercel - React 18 + Vite)"]
    WebApp -->|REST JSON API| API["apps/api (Render - Node 22 + Express)"]
    API -->|Deterministic Matching| EqEngine["packages/equivalence-engine"]
    API -->|RAG / OCR / Guardrails| AI["packages/ai (Gemini SDK)"]
    API -->|Prisma + PostGIS ST_DWithin| DB[("Neon PostgreSQL + PostGIS")]
    API -->|Enqueue Jobs| Worker["apps/worker (pg-boss)"]
    Worker -->|Async Imports & Rollups| DB
```

```text
MedFind/
├── apps/
│   ├── api/                  # Node.js 22 + Express REST API (Auth, Search, Basket, AI, Uploads, Admin)
│   ├── web/                  # React 18 + Vite + Tailwind CSS + Leaflet PWA
│   └── worker/               # pg-boss background worker (CSV imports, rollups, broadcasts)
├── packages/
│   ├── config/               # Zod-validated environment configuration (@medifind/config)
│   ├── shared/               # Shared domain types, enums, and Zod schemas (@medifind/shared)
│   ├── db/                   # Prisma schema, PostGIS migrations, SQL queries, seeds (@medifind/db)
│   ├── equivalence-engine/   # Pure deterministic clinical equivalence classifier
│   └── ai/                   # Gemini integration, guardrails, PII redaction, bilingual verify
├── .github/workflows/        # CI (lint, typecheck, Vitest, build) & Docker image workflows
├── vercel.json               # Vercel Vite build + SPA routing configuration
├── render.yaml               # Render Blueprint (API + Postgres reference)
├── neon.ts                   # Neon project branch configuration
└── docker-compose.yml        # Local PostgreSQL + PostGIS & Redis stack
```

---

## ⚡ Local Quick Start

### 1. Prerequisites
- **Node.js**: `v22.x` LTS (`node -v`)
- **pnpm**: `v9.15.9` (`corepack enable`)
- **Database**: Docker (`docker compose up -d postgres redis`) **or** a Neon PostgreSQL connection string (`neon init`)

### 2. Setup & Run
```bash
git clone https://github.com/Kushagra2024-code/MedFind.git
cd MedFind

cp .env.example .env
# Update DATABASE_URL (and optionally GEMINI_API_KEY) in .env

# Start local PostGIS & Redis if using Docker
docker compose up -d postgres redis

# Install dependencies & generate Prisma client
pnpm install
pnpm --filter @medifind/db prisma:generate

# Run migrations & seed reference + demo data
pnpm --filter @medifind/db exec prisma migrate deploy
pnpm db:seed

# Start web, API, and worker in parallel
pnpm dev
```

- **Web App (PWA):** [http://localhost:3000](http://localhost:3000)
- **API Server:** [http://localhost:3001](http://localhost:3001)
- **API Health Check:** [http://localhost:3001/api/health](http://localhost:3001/api/health)

---

## 🚀 Cloud Deployment (Vercel + Render + Neon)

1. **Database (Neon):**
   - PostgreSQL with `postgis`, `pg_trgm`, `unaccent`, `pgcrypto`, and `citext` enabled via `packages/db/prisma/migrations/0_init/migration.sql`.
   - Use the **Direct (unpooled)** connection string for `DATABASE_URL` during `prisma migrate deploy`.
2. **Backend API (Render — `medfind-4k8s`):**
   - Configured via [render.yaml](render.yaml):
     - **Build:** `NODE_ENV=development pnpm install --frozen-lockfile && pnpm --filter @medifind/db prisma:generate && pnpm --filter './packages/*' build && pnpm --filter @medifind/api build`
     - **Start:** `pnpm --filter @medifind/db exec prisma migrate deploy && pnpm --filter @medifind/db seed:prod && node apps/api/dist/index.js`
     - **Health Check:** `/api/health`
     - **Required Env Vars:** `NODE_VERSION=22.23.3`, `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN=https://medfind-9ged.vercel.app`, `DEMO_MODE=false`, `EQUIVALENCE_ENGINE_VERSION=1` *(plus optional `GEMINI_API_KEY`)*.
3. **Frontend PWA (Vercel — `medfind-9ged`):**
   - Configured via [vercel.json](vercel.json) with SPA fallback rewrites.
   - **Env Var:** `VITE_API_URL=https://medfind-4k8s.onrender.com`.

---

## 🧪 Verification & Tests

```bash
pnpm lint       # ESLint + architectural boundary checks
pnpm typecheck  # TypeScript check across all workspaces
pnpm test       # Vitest suites (apps/web, packages/equivalence-engine, apps/api)
pnpm build      # Production build for all packages and apps
```

---

## 📜 License
Private & Confidential — MediFind Project.
