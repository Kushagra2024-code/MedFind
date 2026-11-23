# MediFind — Engineering Implementation Blueprint

> **AI-Powered Affordable Medicine Discovery Platform** — *Affordable Medicines. Accessible Healthcare. For Everyone.*
> Team Error_200 · IIIT Lucknow · AI Kaushal Hackathon 2026
> Document version 1.0 · Prepared 23 Nov 2026 · Source of truth: `MediFind_Championship_Pitch_Deck.pptx` (16 slides) + the two briefs supplied with it.

---

## 0. How to read this document

Every statement is tagged so a developer always knows where it came from:

| Tag | Meaning |
|---|---|
| **[PPT]** | Explicitly stated in the pitch deck (slide number given). |
| **[BRIEF]** | Requested in your written brief but **not** in the deck (e.g., stock prediction, shortage detection, data-quality agent). Treated as scope to be planned, not as "already existing". |
| **[REC]** | My engineering recommendation. Either an improvement to the deck's proposal or a decision the deck left open. |
| **[GAP]** | Missing or inconsistent information. An assumption is stated next to it. |
| **[VERIFY]** | An external fact (API, licence, limit) that must be re-checked before relying on it. |

Priorities: **P0** = MVP, **P1** = important, **P2** = advanced, **P3** = future. In the phase-based brief these map to MVP / Phase 2 / Phase 3 as shown in §3.

**Reading order for a dev team:** §1 → §5 → §7 → §8 → §13 → §14. Everything else is reference.

---

## Table of contents

1. Executive summary
2. PPT requirements analysis (+ gaps and open questions)
3. Feature matrix and prioritisation
4. Recommended technology stack
5. System architecture
6. Mermaid diagrams
7. Database schema and ER diagram
8. Medicine Equivalence Engine design
9. AI and RAG architecture
10. Backend API specification
11. Frontend page-by-page plan
12. Monorepo folder structure
13. Development roadmap (phases)
14. Day-by-day task breakdown (MVP) and team plan
15. External data sources and integrations
16. Security, privacy and healthcare safety
17. Testing strategy
18. Deployment strategy
19. Performance and scalability
20. Risks and mitigation
21. Final MVP acceptance checklist
22. Appendix: sample data, CSV template, glossary

---

## 1. Executive summary

**What MediFind is [PPT s1–s4].** One search box (text, voice, strip photo, barcode; English/Hindi/regional) that answers four questions for a citizen at once: *Which validated equivalents exist? What do they cost? Which nearby pharmacy or Jan Aushadhi Kendra has it, and how fresh is that information? Which public schemes apply?* On the supply side, a free dashboard lets local pharmacies upload stock and prices and respond to "missing medicine" requests.

**The single most important design decision [PPT s6, s11].** Clinical equivalence is decided by a **deterministic, rule-based engine with pharmacist-validated rules**. Generative AI is confined to language understanding, OCR structuring and plain-language explanations. This blueprint preserves that boundary as a hard architectural rule: *the LLM package has no import path to the equivalence tables for writing, and the equivalence package has no import path to the LLM.*

**Recommended architecture [REC].** A **modular monolith** (Node.js + TypeScript + Express) over **PostgreSQL + PostGIS + pg_trgm (+ pgvector for RAG only)**, a React/TypeScript PWA, a background worker process, and optional Redis. No microservices, Kafka or Kubernetes. A Python service is introduced only in Phase 3 for demand forecasting.

**What changes versus the deck [REC].**

| Deck proposal | Recommendation | Reason |
|---|---|---|
| Redis in the core stack | Optional for MVP; use Postgres + in-process cache first | Fewer moving parts on free tiers; add Redis at P1 for rate limiting and hot-lookup caching |
| "11 normalized entities" | ~30 tables (≈22 for MVP) | The 11 entities are domains, not tables; provenance, audit, review and AI logging need their own tables |
| Freshness thresholds differ (s7: <2h / >24h; s13: <6h / >24h) | One configurable policy: Fresh ≤ 6h · Aging 6–24h · Stale > 24h | Resolves an internal contradiction **[GAP]** |
| "sub-50 ms geospatial queries" (s11) | Target ≤ 50 ms **database time** at pilot scale, ≤ 200 ms p95 end-to-end | 50 ms end-to-end is not a safe promise over a network |
| Barcode scanning (s9) | Phase 2 and behind a lookup table; text/OCR is the primary path | No verified public India medicine-barcode database **[VERIFY]** |
| Bhashini for multilingual (s9, s11) | Browser speech + `react-i18next` for MVP; Bhashini in Phase 2 | Bhashini's public API documentation positions free access as proof-of-concept and asks production users to contact the Bhashini team **[VERIFY]** |
| LangChain + LangGraph [BRIEF] | Not for MVP. Thin hand-written pipeline first | The RAG flow is linear; a graph framework adds complexity without value until multi-step agents exist |

**Delivery plan in one paragraph.** With 4 students at ~25–30 productive hours/week: **P0 MVP in 8 weeks**, P1 in weeks 9–14, P2 (OCR, voice, RAG, Bhashini) in weeks 15–20, and hardening/launch in weeks 21–22. A solo developer needs roughly 2.2–2.5× as long and must cut scope as shown in §13.4. For a **hackathon demo** the deck's own three-step walkthrough (s16) is achievable in 3–4 weeks by building only the P0 "demo spine" listed in §13.5.

**Non-negotiable product rules (derived from the deck).**
1. Official catalogue prices are never shown as live stock (s7, s12 "Zero Ambiguity Rule").
2. Tier C is never displayed as a substitute (s6, s13).
3. OCR results require user confirmation before any lookup (s9).
4. No autonomous prescribing or substitution (s9, s13).
5. Every price/stock/scheme datum shows its source label and timestamp (s12).
6. Search order is never influenced by payment (s15).

---

## 2. PPT requirements analysis

### 2.1 Core concept and problem [PPT s1–s3]

- **Problem.** Medicine data is scattered across pharmacies, price lists and portals. A patient must make six hops: prescription → call stores → guess price → search salts → find PMBJP → find schemes.
- **Solution.** One query fans out to six connected systems and returns one local-language view.
- **Four pain points named:** blind local stock; opaque pricing; hidden generic/Jan Aushadhi alternatives; siloed welfare and language barriers.

### 2.2 Target users and personas

| Persona | Source | Needs | Key flows |
|---|---|---|---|
| **P1 Citizen / patient** (urban or semi-urban) | [PPT s1–5] | Cheaper safe alternative; nearest stock; price | Search → alternatives → map → reserve |
| **P2 Caregiver of a chronic patient** | [PPT s8 "monthly basket"] | Monthly cost across several medicines | Add medicines to basket → compare totals |
| **P3 Low-literacy / regional-language citizen** | [PPT s9] | Voice, big text, icons, local language | Voice query → read-aloud summary |
| **P4 Pharmacy owner / chemist** | [PPT s10] | Footfall, easy stock updates, demand signal | Register → license verify → CSV upload → respond to requests |
| **P5 Pharmacy staff** | [REC] | Update stock without owner access to billing/settings | Toggle stock, update price |
| **P6 Clinical reviewer (pharmacist/clinician)** | [PPT s13 "Clinical Reviewer portal"] | Validate equivalence rules and Tier B cases | Review queue → approve/reject with reason |
| **P7 Platform admin** | [REC] | Verify pharmacies, manage schemes, view audit logs | Verification queue, data-quality review |

### 2.3 Business objectives and sustainability [PPT s15]

- Reduce repeated store trips and price opacity; surface Jan Aushadhi and public schemes.
- Revenue model (proposed): **zero paid rankings**, freemium pharmacy SaaS (free listing + CSV; paid analytics / POS sync for chains), CSR / DPI / public-health grants.
- **KPIs (TBD in deck):** supply coverage (verified pharmacies, % fresh <24h), catalogue depth, potential vs realised savings, regional-language searches and scheme discoveries. **[REC]** Instrument these from day one (see §19.6) because the deck leaves them undefined.

### 2.4 Functional requirements extracted from the deck

| ID | Requirement | Slide |
|---|---|---|
| FR-01 | Unified search by brand, generic/salt; fuzzy matching and salt indexing | 1, 4, 11 |
| FR-02 | Voice search (Hindi/English/regional) with read-aloud (TTS) | 1, 9 |
| FR-03 | Barcode scan and strip/packaging photo OCR with **mandatory user confirmation** | 1, 9 |
| FR-04 | Structured medicine DB: active ingredients, exact salts, combinations, strengths, dosage forms, release profile, route | 4, 6, 12 |
| FR-05 | 8-parameter equivalence graph with Tier A / B / C gating | 4, 6 |
| FR-06 | Show composition, validated alternatives and clinical notice on one screen | 5 |
| FR-07 | Nearby pharmacy map (3 km default), directions, open hours, freshness label | 1, 5, 7 |
| FR-08 | Inventory + store-reported price with `updated_at`, freshness decay labels | 7, 12, 13 |
| FR-09 | Reservation request on a pharmacy item | 4, 5 |
| FR-10 | Price comparison: branded MRP vs validated generic vs Jan Aushadhi, with provenance and last-verified date | 4, 8 |
| FR-11 | Monthly affordability calculator over a multi-medicine basket; honest "estimated vs realised" savings | 4, 8 |
| FR-12 | Price history trends (planned) | 8, 15 |
| FR-13 | PMBJP official catalogue + Kendra locator with directions; catalogue ≠ Kendra stock | 4, 8 |
| FR-14 | PM-JAY benefit summary, eligibility checklist, documents, steps, official `.gov.in` links; state schemes by region | 8 |
| FR-15 | Missing Medicine Request network (anonymised broadcast → pharmacy response → citizen notified) | 7, 10 |
| FR-16 | Pharmacy onboarding with drug-licence and identity verification | 10, 13 |
| FR-17 | Pharmacy dashboard: manual toggles, bulk CSV/Excel, price sync, live requests, demand stats | 10 |
| FR-18 | Low-literacy mode: large text, high contrast, voice nav, screen-reader semantics, green/amber/red badges | 9 |
| FR-19 | RBAC: Citizen, Verified Pharmacy, Clinical Reviewer | 13 |
| FR-20 | Search needs **no login**; saved prescriptions/alerts use encrypted storage | 13 |
| FR-21 | API rate limiting, input sanitisation, TLS | 13 |
| FR-22 | Redis caching for hot lookups (planned) | 13 |
| FR-23 | POS/ERP integrations (future) | 10, 15 |
| FR-24 | Provenance badges: Official Published / Store-Reported / Updated Xh Ago / Tier A–Review / User-Confirmed | 12 |

### 2.5 Non-functional requirements

| NFR | Deck says | Measurable target **[REC]** |
|---|---|---|
| Speed | "Engineered for speed" (s11); sub-50 ms geospatial | See §19.1 |
| Accessibility | Screen reader, ARIA, high contrast, large touch targets (s9) | WCAG 2.2 AA on core flows; Lighthouse a11y ≥ 95 |
| Privacy | Minimal PII; encrypted saved prescriptions (s13) | DPDP-aligned consent + retention (§16.6) |
| Safety | Zero LLM equivalence decisions (s6, s9, s11) | 0 equivalence outputs reachable from LLM code paths; enforced by tests |
| Availability | "Production scalability [planned]" | 99.5% for pilot (best-effort on free tier) |
| Cost | Zero per-call map licensing (s11) | Free/low-cost stack for MVP; ≤ ₹3,000/month pilot |
| Offline/low-bandwidth | PWA, "mobile-first" (s9, s11) | Installable PWA; app shell cached; 3G-usable search page ≤ 250 KB JS gz |

### 2.6 Unique selling points [PPT s14]

Cross-pharmacy local inventory; 8-point composition matching; side-by-side multi-source price comparison; PMBJP price + Kendra map; unified scheme hub; regional voice/low-literacy as core design; two-sided missing-stock network; single unified discovery screen.

### 2.7 Missing information, gaps and unrealistic assumptions

| # | Gap / issue | Why it matters | Assumption / resolution **[REC]** |
|---|---|---|---|
| G1 | **No medicine master-data source named.** | The whole product depends on a clean composition dataset. | Seed from the official PMBJP product list + NPPA scheduled-formulation data + a curated top-N salts list; brand-level data entered through admin import with provenance. See §15. |
| G2 | **No pharmacist/clinician reviewers identified.** | Tier A requires pharmacist-validated rules (s6). Without a human reviewer the product cannot honestly show Tier A. | Recruit ≥ 1 licensed pharmacist (faculty contact, partner pharmacy, or medical college) before Phase 4. Until then the UI labels all matches "Pending clinical validation" (see §8.7). |
| G3 | Freshness thresholds inconsistent (s7 vs s13). | UI and logic need one policy. | Fresh ≤ 6h, Aging 6–24h, Stale > 24h; configurable. |
| G4 | Search radius inconsistent (3 km on s1/s7 vs 2 km alert on s10). | Different features. | Search default 3 km (max 10 km); request broadcast default 2 km, user-selectable 1–5 km. |
| G5 | Cold-start supply: no pharmacies = no inventory. | Product looks empty. | Seed OSM pharmacy directory (locations only, labelled "no live stock") + PMBJP Kendras; pilot-onboard 5–10 real pharmacies; demo uses clearly labelled demo data. |
| G6 | Barcode path undefined. | No assumed barcode→medicine dataset. | P2; build a `product_barcodes` table filled through OCR confirmations and pharmacy uploads. |
| G7 | "Reserve" semantics undefined (payment? hold time?). | Legal and UX impact. | Non-binding hold request, no payment; pharmacy accepts within 30 min; hold ≤ 3h. |
| G8 | Login method for citizens undefined. | Phone OTP in India requires SMS provider and DLT registration. | MVP: email+password and Google sign-in; phone OTP in P1/P2. Search stays login-free. |
| G9 | Languages undefined beyond Hindi/English. | Content and QA effort. | MVP: English + Hindi UI. P2: add 2–3 regional languages chosen by pilot geography. |
| G10 | Dosage / quantity for monthly basket. | Affordability needs units/month. | User enters units per day or per month; **never inferred or advised by AI**. |
| G11 | Legal position on generic substitution info in India. | Regulatory exposure. | Information only, clinical notice on every result, no "switch" CTA; obtain legal review before public launch (§16.8). |
| G12 | Deck competitive table is qualitative. | Judges may probe. | Prepare evidence for each cell before the demo. |
| G13 | PM-JAY eligibility "checker" implied (s8 "PM-JAY Eligibility", s1). | Eligibility is determined by official systems. | Show a **checklist and links only**; never state a person is eligible (§9.9). |
| G14 | "Verified 1h ago" requires pharmacies to update frequently. | Stale data erodes trust. | "Confirm still valid" one-tap action; auto-decay labels; reminders (§10 Inventory). |

### 2.8 Questions that materially affect architecture

Ask these in Phase 0; defaults are given so work is not blocked.

1. **Hackathon deadline and judging format?** Default: 4 weeks to demo, P0 spine only.
2. **Will a licensed pharmacist/clinician review Tier A rules?** Default: yes, 1 reviewer, sample of ~200 validated groups.
3. **Pilot geography (city/state)?** Default: Lucknow, Uttar Pradesh; Hindi + English.
4. **Is hosting limited to free tiers?** Default: yes for MVP.
5. **Is the team permitted to contact pharmacies for pilot onboarding?** Default: yes, 5–10 stores.
6. **Which brand-level data licence do you hold or can obtain?** Default: none → build from official lists and manual curation.

---

## 3. Feature matrix and prioritisation

**Phase mapping.** MVP = P0 · Phase 2 = P1 + P2 · Phase 3 = P3 (plus selected P2 AI).
**Complexity:** S ≤ 2 dev-days · M 3–5 · L 6–10 · XL > 10.

| ID | Feature | Description | User | Priority | Phase | Depends on | Cx | Origin |
|---|---|---|---|---|---|---|---|---|
| F01 | Unified text search | Fuzzy brand/generic/salt search, typo tolerant | Citizen | P0 | MVP | Medicine DB | M | PPT s4 |
| F02 | Medicine detail | Composition, strength, form, release, route, manufacturer | Citizen | P0 | MVP | F01 | S | PPT s5 |
| F03 | Equivalence engine | 8-param deterministic matching, Tier A/B/C | Citizen/Reviewer | P0 | MVP | F02 | XL | PPT s6 |
| F04 | Alternatives list | Tier A + Tier B (with warning); Tier C hidden | Citizen | P0 | MVP | F03 | M | PPT s5 |
| F05 | Auth + RBAC | Roles, sessions, rate limits | All | P0 | MVP | — | M | PPT s13 |
| F06 | Pharmacy registration | Profile, location, licence upload | Pharmacy | P0 | MVP | F05 | M | PPT s10 |
| F07 | Admin pharmacy verification | Approve/reject with reason | Admin | P0 | MVP | F06 | S | PPT s13 |
| F08 | Inventory manual update | Toggle stock, set price, auto timestamp | Pharmacy | P0 | MVP | F07 | M | PPT s10 |
| F09 | CSV/Excel bulk upload | Validate, map, preview, commit; idempotent | Pharmacy | P0 | MVP | F08 | L | PPT s10 |
| F10 | Nearby pharmacy search | PostGIS radius, open-now, freshness | Citizen | P0 | MVP | F08 | M | PPT s7 |
| F11 | Map UI | Leaflet + OSM markers, directions deep-link | Citizen | P0 | MVP | F10 | M | PPT s7 |
| F12 | Freshness labels | Fresh/Aging/Stale computed at read time | Citizen | P0 | MVP | F08 | S | PPT s13 |
| F13 | Price comparison | Branded MRP vs validated generic vs store vs PMBJP, with provenance | Citizen | P0 | MVP | F03, F16 | M | PPT s8 |
| F14 | Provenance badges | Official / Store-Reported / Updated Xh ago / Tier / User-Confirmed | Citizen | P0 | MVP | all data | S | PPT s12 |
| F15 | Clinical notice + disclaimers | Persistent on every substitution view | Citizen | P0 | MVP | — | S | PPT s5 |
| F16 | Official price ingestion | PMBJP catalogue + NPPA ceiling import | Admin | P0 | MVP | Medicine DB | M | PPT s12 |
| F17 | Jan Aushadhi Kendra locator | Kendra list geocoded; "catalogue ≠ stock" labelling | Citizen | P0 (basic) | MVP | F16 | M | PPT s8 |
| F18 | i18n UI (EN/HI) | Static UI strings, language toggle | Citizen | P0 | MVP | — | S | PPT s1 |
| F19 | Reviewer console | Review queue, approve/reject rules, audit | Reviewer | P0 | MVP | F03 | L | PPT s13 |
| F20 | Government scheme hub | PMBJP, PM-JAY, state scheme pages with checklists + official links | Citizen | P1 | Phase 2 | — | M | PPT s8 |
| F21 | Affordability calculator | Multi-medicine monthly basket; estimated vs realised | Citizen | P1 | Phase 2 | F13 | M | PPT s8 |
| F22 | Missing Medicine Requests | Anonymised broadcast, pharmacy response, notification | Citizen/Pharmacy | P1 | Phase 2 | F08, notif. | L | PPT s7 |
| F23 | Reservation request | Non-binding hold with pharmacy accept | Citizen/Pharmacy | P1 | Phase 2 | F08 | M | PPT s5 |
| F24 | Notifications | In-app + web push + email | All | P1 | Phase 2 | F22 | M | REC |
| F25 | Pharmacy demand analytics | Searches/unfound counts near store | Pharmacy | P1 | Phase 2 | search logs | M | PPT s10 |
| F26 | Low-literacy mode | Large text, icons, simplified layout | Citizen | P1 | Phase 2 | F18 | M | PPT s9 |
| F27 | Voice search + read aloud | Browser speech MVP; Bhashini P2 | Citizen | P2 | Phase 2 | F01 | M–L | PPT s9 |
| F28 | Grounded AI assistant (RAG) | Scheme/PMBJP Q&A with citations; tool-grounded medicine answers | Citizen | P2 | Phase 2 | F20 | XL | PPT s9 + BRIEF |
| F29 | Prescription/strip OCR | Gemini vision → candidate list → confirm | Citizen | P2 | Phase 2 | F01 | L | PPT s9 |
| F30 | Barcode scan | Client scanner + `product_barcodes` lookup | Citizen | P2 | Phase 2 | F29 | M | PPT s9 |
| F31 | Regional languages (+Bhashini) | NMT/ASR/TTS for 2–3 languages | Citizen | P2 | Phase 2 | F18, F27 | L | PPT s9 |
| F32 | Saved prescriptions/alerts | Encrypted storage, consent, retention | Citizen | P2 | Phase 2 | F05 | M | PPT s13 |
| F33 | Redis cache + rate limiting | Hot lookups, per-IP/user limits | System | P1 | Phase 2 | — | S | PPT s13 |
| F34 | AI Medicine Copilot (NL requirements) | "cheapest option near me under ₹X" via tool-calling | Citizen | P2 | Phase 3 | F28 | L | BRIEF |
| F35 | AI Affordability Predictor | Expected monthly spend/savings ranges from verified prices | Citizen | P2 | Phase 3 | F21 | M | BRIEF |
| F36 | Price history | Trends per pharmacy and ceiling revisions | Citizen | P3 | Phase 3 | F13 | M | PPT s8 |
| F37 | Stock demand forecasting | Per-SKU forecast for pharmacies | Pharmacy | P3 | Phase 3 | sales data | XL | BRIEF |
| F38 | Shortage detection | Anomalous demand + stockout signals | Admin/Pharmacy | P3 | Phase 3 | F25, F37 | L | BRIEF |
| F39 | AI Data-Quality Agent | Duplicates, missing attributes, inconsistencies → human queue | Admin | P3 | Phase 3 | Medicine DB | L | BRIEF |
| F40 | POS/ERP integration | Inventory sync API for chains | Pharmacy | P3 | Phase 3 | F09 | XL | PPT s10, s15 |
| F41 | Multi-city / state packs | Per-state schemes, language packs | System | P3 | Phase 3 | F20, F31 | L | PPT s13 |
| F42 | Freemium billing | Paid analytics tier | Pharmacy | P3 | Phase 3 | F25 | L | PPT s15 |
| F43 | Audit log viewer | Searchable immutable log | Admin | P0 (write) / P1 (UI) | MVP/2 | F05 | S | REC |
| F44 | Data provenance records | Every imported row keeps source + version | Admin | P0 | MVP | F16 | S | PPT s12 |
| F45 | PWA install + offline shell | Service worker, manifest | Citizen | P1 | Phase 2 | — | S | PPT s11 |

**Scope discipline.** The deck labels Phase 1 as "Prototype/In Progress" and places Jan Aushadhi, schemes and voice in Phase 2, barcode/OCR and missing-medicine network in Phase 3 (s15). **[REC]** I keep that order for the *production* plan but pull a **basic PMBJP catalogue + Kendra locator into P0** because it is the cheapest, most defensible source of Tier A matches and price comparison, and it is central to the deck's value proposition.

---

## 4. Recommended technology stack

### 4.1 Stack at a glance

| Layer | Choice | MVP? | Deck? |
|---|---|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS | Yes | React/TS/Tailwind [PPT s11]; Vite is [REC] |
| Frontend libs | React Router, TanStack Query, Zod, react-hook-form, react-i18next, react-leaflet, vite-plugin-pwa | Yes | [REC] |
| Backend | Node.js 20 LTS + Express + TypeScript | Yes | [PPT s11] |
| Validation | Zod (shared with frontend) | Yes | [REC] |
| ORM | Prisma + raw SQL (`$queryRaw`) for PostGIS/trigram | Yes | Prisma [PPT s11] |
| Database | PostgreSQL 16 + PostGIS + pg_trgm (+ unaccent) | Yes | [PPT s11] |
| Vector search | pgvector inside the same Postgres | P2 | [BRIEF] — justified only for RAG |
| Jobs | pg-boss (Postgres-backed queue) | Yes | [REC] instead of a Redis queue |
| Cache / rate limit | Redis (Upstash or self-hosted) | P1 | [PPT s13] |
| Object storage | S3-compatible (Cloudflare R2 or Supabase Storage) | Yes | [REC] |
| Maps | Leaflet + OpenStreetMap tiles | Yes | [PPT s7, s11] |
| AI LLM | Gemini API (Flash-class model) via official SDK | P0-lite / P2 | [PPT s11] |
| Orchestration | Plain TypeScript pipeline; LangChain.js only for text splitters if wanted; LangGraph deferred | P2 | [BRIEF] evaluated and deferred |
| Multilingual | react-i18next (UI) → Browser Web Speech (voice, MVP) → Bhashini (P2) | EN/HI MVP | Bhashini [PPT s9, s11] |
| OCR | Gemini vision (primary), Tesseract.js/`tesseract` (fallback) | P2 | [PPT s9] |
| Forecasting | Python (statsmodels/LightGBM) microservice | P3 | [BRIEF] |
| Testing | Vitest, Supertest, Playwright, k6, axe-core | Yes | [REC] |
| CI/CD | GitHub Actions | Yes | [REC] |
| Containers | Docker + docker-compose (local), Docker for API/worker deploys | Yes | [REC] |
| Observability | pino logs, Sentry (free), UptimeRobot, Prometheus-compatible `/metrics` later | Yes (basic) | [REC] |

### 4.2 Why each technology (what it solves, where, pros/cons, alternatives)

**React + TypeScript + Vite + Tailwind (Frontend)**
- *Why:* type-safe UI for clinical data (a tier or strength typed wrongly is a safety bug), rapid mobile-first styling, installable PWA.
- *Where:* `apps/web`.
- *Pros:* team familiarity, huge ecosystem, Zod type sharing. *Cons:* SPA has weaker SEO and first-load cost than SSR.
- *Alternative:* Next.js. **[REC]** Vite SPA is enough—search is app-like, not content SEO—and avoids SSR hosting complexity. Revisit if public scheme pages need SEO (static-generate those later).
- *Rule:* keep first-load JS ≤ 250 KB gzipped on `/search`; lazy-load Leaflet, OCR camera and charts.

**Express (Node.js)**
- *Why:* deck choice; team skill; easy modular structure. *Pros:* simple, mature middleware (helmet, rate-limit). *Cons:* no built-in structure → we impose a module layout (§12). *Alternatives:* Fastify (faster, schema-first), NestJS (structure, heavier). Stay with Express for fidelity to the deck; adopt Fastify only if profiling demands.

**PostgreSQL + PostGIS + pg_trgm**
- *Why:* medicines are relational (many-to-many salts with per-ingredient strengths); PostGIS provides `ST_DWithin` + GiST for radius queries; `pg_trgm` provides typo-tolerant search without a search engine.
- *Pros:* one datastore for relational, spatial, text and (later) vector. *Cons:* free-tier storage caps; full-text for Indic scripts is limited (use trigram + transliteration table).
- *Alternative:* Elasticsearch/Meilisearch for search. **[REC]** not needed at < 100k medicines; add Meilisearch only if p95 search > 300 ms after tuning.

**Prisma ORM**
- *Why:* typed queries and migrations. *Cons:* no native PostGIS/`pg_trgm` operators; geography must be declared `Unsupported("geography(Point,4326)")` and queried with `$queryRaw`. *Mitigation:* confine raw SQL to `packages/db/src/sql/*.ts` with tests. *Alternative:* Drizzle or Kysely (better SQL control). Keep Prisma per the deck.

**pgvector**
- *Justified?* Yes, but only for RAG (F28). The corpus is small (thousands of chunks), so a separate vector database is over-engineering. *Cons:* ANN tuning; free tiers limit extensions (Neon and Supabase both offer pgvector and PostGIS **[VERIFY]**). *Postpone to P2.*

**pg-boss (jobs)**
- *Why:* CSV processing, official-data imports, notifications, equivalence recomputation and OCR must not block API requests. pg-boss uses the existing Postgres so MVP needs no Redis. *Cons:* lower throughput than Redis queues (fine here). *Alternative:* BullMQ (needs Redis; polling consumes free-tier command quotas).

**Redis (P1)**
- *Why:* (a) shared rate-limit counters across API instances, (b) cache for hot, rarely-changing lookups (top medicine compositions, PMBJP lists, scheme records [PPT s13]). *Cons:* extra service; stale cache risk—cache **only** immutable-ish data, never inventory freshness labels. Before Redis, use an in-process LRU (`lru-cache`) with short TTLs.

**Object storage (R2/Supabase)**
- *Why:* pharmacy licence documents, prescription images, CSV originals. Private buckets, signed URLs, virus-scan hook, size/type limits.

**Gemini API**
- *Why:* multilingual understanding, vision-capable OCR structuring, plain-language summaries [PPT s11]. *Where:* `packages/ai` only. *Pros:* generous free tier for prototypes; multilingual. *Cons:* quota/rate limits, latency, non-determinism, data leaves India region **[VERIFY]**, model names change. *Mitigation:* provider interface (`LlmProvider`) so another model can be swapped; strict JSON schema outputs; golden-set evaluation; never in the equivalence path. *Check the current model name and free-tier limits in Google AI Studio docs before coding.*

**LangChain / LangGraph [BRIEF]**
- *Verdict:* **defer.** The assistant is retrieve → validate → generate. Hand-written TypeScript is easier to test and audit. Adopt LangGraph only when a multi-step stateful agent (Copilot with several tool calls and human confirmation) proves too awkward by hand.

**Bhashini**
- *Why:* government multilingual platform (ASR, NMT, TTS pipelines). *Reality check [VERIFY]:* its developer docs describe pipelines identified by a Pipeline ID and state that production use or charging end users requires contacting the Bhashini team for a paid/approved version. *Plan:* MVP uses browser `SpeechRecognition`/`speechSynthesis` for `hi-IN`/`en-IN` (Chrome/Android support varies); Bhashini integrated behind a `SpeechProvider` interface in Phase 2; formal approval requested early. Fallback providers: Sarvam, AI4Bharat models, or Google Cloud Speech/Translate.

**OpenStreetMap + Leaflet**
- *Why:* no per-call licence fee [PPT s11]. *Limits:* the public OSM tile server has a usage policy and is not for heavy production use; use a tile provider (e.g., MapTiler free tier, Stadia, or self-hosted) before launch **[VERIFY]**. Attribution is mandatory.

**Docker, GitHub Actions** — reproducible environments and CI. Not Kubernetes: one API + one worker container are enough.

**Testing tools** — Vitest (unit), Supertest (API), Playwright (E2E), k6 (load), axe-core (accessibility), `@testcontainers/postgresql` (DB tests against real PostGIS).

### 4.3 Technologies deliberately excluded

| Excluded | Reason |
|---|---|
| Microservices, Kafka, Kubernetes | No demonstrated need; operational overhead exceeds team capacity |
| GraphQL | REST + OpenAPI is enough; simpler caching and rate limiting |
| Separate vector DB (Pinecone, Qdrant) | pgvector suffices at this scale |
| Neo4j for the "graph" | The "equivalence graph" is a derived relational structure (classes + edges); a graph DB adds a second source of truth |
| Elasticsearch | Postgres trigram handles the MVP catalogue |
| Google Maps/Places | Per-call cost and terms restrict storing data; deck explicitly wants OSM |
| Fine-tuned models | No data, no need |

---

## 5. System architecture

### 5.1 Architectural style: modular monolith **[REC]**

One deployable API (`apps/api`) containing isolated domain modules, plus one worker process (`apps/worker`) built from the same codebase. Modules talk through **service interfaces**, never by reaching into another module's tables.

Why not microservices: the team is 3–4 students, the data model is tightly relational (a search touches medicines, equivalence, inventory and prices in one request), and every network hop adds latency and failure modes. The module boundaries below are drawn so that any one of them could be extracted later (AI and Forecast are the likeliest).

### 5.2 Components and responsibilities

| Component | Responsibility | Talks to |
|---|---|---|
| **Web PWA** (`apps/web`) | Citizen, pharmacy and admin/reviewer UIs; i18n; map; voice/camera capture | API over HTTPS (REST/JSON) |
| **API** (`apps/api`) | Auth, RBAC, validation, orchestration, REST endpoints | Postgres, Redis (opt.), object storage, worker queue |
| **Equivalence package** (`packages/equivalence-engine`) | Pure, deterministic functions: normalise, compare, classify, explain | Called by API and worker; **no I/O, no LLM** |
| **Worker** (`apps/worker`) | CSV ingestion, official-data imports, equivalence recompute, notifications, OCR jobs, retention purge | Postgres (pg-boss), storage, Gemini |
| **AI package** (`packages/ai`) | Intent extraction, OCR structuring, RAG, explanation generation, guardrails | Gemini, Bhashini, retrieval views of DB (**read-only role**) |
| **Postgres** | System of record | — |
| **Redis** (P1) | Cache, rate-limit counters | API |
| **Object storage** | Licence docs, prescription images, CSV files | API (signed URLs), worker |
| **Forecast service** (P3, Python) | Demand prediction | Worker/API via internal HTTP |

### 5.3 Backend module map

```
auth · users · medicines · compositions · search · equivalence · reviews
pharmacies · verification · inventory · uploads · prices · schemes
requests (missing-medicine) · reservations · notifications
ai (intent, ocr, rag, explain) · analytics · admin · audit · files · health
```

Dependency rule (enforced by `eslint-plugin-boundaries` or `dependency-cruiser`): `controllers → services → repositories`; `equivalence-engine` imports nothing from the app; `ai` may **read** medicine/price/inventory through *read services*, never write; no module imports another module's repository.

### 5.4 Frontend architecture

- **Routing:** React Router with three route trees: `/` (citizen), `/pharmacy/*`, `/admin/*` (reviewer + admin). Route guards read the role from the access token.
- **State:** server state in TanStack Query (cache, retries, stale-while-revalidate); UI state in React state/context; no global store needed.
- **Forms/validation:** react-hook-form + Zod schemas imported from `packages/shared` (the same schema validates on the server).
- **i18n:** `react-i18next`, JSON namespaces per feature; Hindi first; language stored in `localStorage` (non-sensitive).
- **Design system:** Tailwind tokens + a small component library (`Badge`, `TierBadge`, `FreshnessBadge`, `SourceBadge`, `PriceCell`, `ClinicalNotice`). **Badges are the only way tier/freshness/source are rendered**, so safety semantics cannot drift between pages.
- **PWA:** `vite-plugin-pwa`; cache app shell and static JSON (language packs); never cache API responses containing inventory beyond a few minutes.
- **Accessibility:** semantic landmarks, ARIA labels, visible focus, colour is never the only signal (icon + text accompany green/amber/red), touch targets ≥ 44 px, `prefers-reduced-motion`, large-text mode.

### 5.5 Authentication and authorisation **[REC]**

- **Citizen**: optional. Anonymous search and map. Account required only for saved prescriptions, alerts, requests, reservations.
- **Credentials:** email+password (Argon2id) and Google OAuth for MVP; phone OTP later.
- **Tokens:** short-lived JWT **access token** (15 min, sent in `Authorization: Bearer`, held in memory); rotating **refresh token** (7–30 days) in an `HttpOnly; Secure; SameSite=Lax` cookie, stored hashed in `refresh_tokens` with reuse detection (reuse ⇒ revoke the whole family).
- **CSRF:** because the access token is not a cookie, the only cookie-authenticated endpoint is `/auth/refresh`; protect it with `SameSite` + an `Origin` check + a custom header requirement.
- **RBAC roles:** `CITIZEN`, `PHARMACY_OWNER`, `PHARMACY_STAFF`, `CLINICAL_REVIEWER`, `ADMIN`.
- **Resource-level checks:** role is necessary but not sufficient. A pharmacy user may modify inventory only where a `pharmacy_members` row links them to that pharmacy **and** the pharmacy is `VERIFIED`. Every such check lives in a policy function (`canEditInventory(user, pharmacyId)`) with unit tests.
- **Permission matrix (abridged):**

| Action | Anon | Citizen | Pharm. staff | Pharm. owner | Reviewer | Admin |
|---|---|---|---|---|---|---|
| Search, view medicine, alternatives, schemes | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Nearby pharmacies | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Create medicine request / reservation | — | ✓ | — | — | — | ✓ |
| Update inventory/prices of own verified pharmacy | — | — | ✓ | ✓ | — | ✓ |
| Manage pharmacy members, licence docs | — | — | — | ✓ | — | ✓ |
| Approve/reject equivalence rules | — | — | — | — | ✓ | ✓* |
| Verify pharmacies, edit schemes, import data | — | — | — | — | — | ✓ |
| View audit logs | — | — | — | — | own scope | ✓ |

\* Admin may *view* and *revoke* but **cannot approve clinical rules** unless the account also holds the reviewer role (separation of duties).

### 5.6 External integrations (summary; detail in §15)

PMBJP product list and Kendra list (downloads/pages from `janaushadhi.gov.in`); NPPA ceiling prices (website/portal data; Pharma Sahi Daam); PM-JAY and state scheme pages (official `.gov.in` links, content curated by admin); OpenStreetMap (map tiles; pharmacy directory via Overpass/Geofabrik extracts; Nominatim for geocoding within policy); Gemini; Bhashini; email provider (Resend/Brevo free tier **[VERIFY]**); Web Push (VAPID).

### 5.7 Caching strategy (summary; detail in §19.3)

| Data | Where | TTL | Invalidation |
|---|---|---|---|
| Medicine detail + composition | in-process LRU → Redis | 24 h | On admin edit / import version bump |
| Equivalence result for a medicine | Postgres materialised table + Redis | until rule version changes | `rule_version` in key |
| PMBJP/NPPA prices | Redis | 12 h | After import job |
| Scheme records | Redis | 6 h | On admin edit |
| Nearby pharmacies / inventory | **Not cached** (or ≤ 30 s) | — | Freshness must be truthful |
| Gemini responses | Not cached for medical content | — | — |

### 5.8 Background jobs (pg-boss queues)

| Queue | Trigger | Work | Retry |
|---|---|---|---|
| `inventory.process_upload` | CSV/Excel uploaded | Parse → validate → match → stage → await confirm/commit | 3× backoff |
| `import.official_prices` | Admin upload / nightly cron | PMBJP/NPPA sync with provenance | 3× |
| `equivalence.recompute` | Composition or rule change | Rebuild classes and Tier B edges for affected ingredients | 5× |
| `requests.broadcast` | Missing-medicine request created | Find pharmacies in radius → notify | 3× |
| `notify.send` | Any notification | In-app + push + email | 5× + DLQ |
| `ai.ocr` | Image uploaded (P2) | Gemini vision → candidates | 2× |
| `retention.purge` | Daily cron | Delete expired prescription images, old logs | — |
| `analytics.rollup` | Hourly cron | Aggregate search/unfound counts | — |

### 5.9 Notification system **[REC]**

Channels in order of cost: (1) in-app notification centre (Postgres table + polling every 30–60 s; upgrade to Server-Sent Events later); (2) Web Push (VAPID, free) for installed PWA; (3) email (free-tier provider); (4) SMS/WhatsApp deferred (cost + DLT/template approval). User preferences stored per channel. Message templates are versioned and localised.

### 5.10 Real-time communication

Not needed at MVP. Missing-medicine alerts to pharmacies can be delivered by polling + web push. If live updates become valuable, use **SSE** (one-way server → client, works through proxies, no WebSocket infrastructure). Do not introduce WebSockets or Socket.IO without a measured need.

### 5.11 File storage

Private buckets: `licences/`, `prescriptions/`, `uploads/inventory/`. Rules: MIME sniffing (magic bytes), size caps (images ≤ 8 MB, CSV ≤ 5 MB, Excel ≤ 10 MB), re-encode images (strip EXIF/GPS), random object keys, signed URLs ≤ 5 min, antivirus hook (ClamAV in worker or provider scan) before processing, server-side encryption at rest, retention policy in §16.6.

### 5.12 Deployment topology (MVP)

```
Cloudflare Pages / Vercel ── web (static PWA)
Render / Railway / Fly.io ── api container  ─┐
                              worker container ┼── Neon / Supabase Postgres (PostGIS, pg_trgm, pgvector)
Upstash Redis (P1) ───────────────────────────┤
Cloudflare R2 / Supabase Storage ─────────────┘
External: Gemini · Bhashini · OSM tiles · email · web push
```
Free-tier realities are in §18.4.

---

## 6. Mermaid diagrams

### 6.1 High-level architecture

```mermaid
flowchart TB
  subgraph Clients
    C[Citizen PWA]
    P[Pharmacy Dashboard]
    A[Admin / Reviewer Console]
  end
  subgraph Edge
    CDN[CDN / Static Hosting]
  end
  subgraph Backend["Backend (modular monolith)"]
    GW[Express API<br/>Auth · RBAC · Rate limit · Validation]
    SRCH[Search module]
    EQ[Equivalence module<br/>uses engine package]
    INV[Pharmacy + Inventory]
    PR[Prices + Schemes]
    REQ[Requests + Notifications]
    AI[AI module<br/>intent · OCR · RAG · explain]
  end
  subgraph Workers
    W[pg-boss worker<br/>CSV · imports · recompute · notify · OCR]
  end
  subgraph Data
    PG[(PostgreSQL<br/>PostGIS · pg_trgm · pgvector)]
    RD[(Redis - P1)]
    OBJ[(Object storage)]
  end
  subgraph External
    GEM[Gemini API]
    BHA[Bhashini]
    OSM[OSM tiles / Overpass]
    GOV[PMBJP · NPPA · PM-JAY<br/>official sources]
  end
  C & P & A --> CDN --> GW
  GW --> SRCH & EQ & INV & PR & REQ & AI
  SRCH & EQ & INV & PR & REQ --> PG
  GW --> RD
  GW --> OBJ
  GW -- enqueue --> PG
  W -- dequeue --> PG
  W --> OBJ
  W --> GEM
  AI --> GEM
  AI --> BHA
  AI -. read-only .-> PG
  C --> OSM
  W --> GOV
```

### 6.2 Component interaction (one search request)

```mermaid
flowchart LR
  U[User query] --> V[Validate + normalise]
  V --> I{Intent needed?}
  I -- free text / voice --> L[AI: intent + entity extraction<br/>JSON only, no clinical claims]
  I -- plain brand/salt --> S
  L --> S[Search service<br/>trigram + salt index]
  S --> M[(medicines + compositions)]
  S --> Pick[Resolved medicine ID<br/>user-confirmed if ambiguous]
  Pick --> E[Equivalence service<br/>precomputed class + edges]
  Pick --> PRC[Price service<br/>MRP · ceiling · PMBJP · store prices]
  Pick --> N[Nearby service<br/>PostGIS radius + freshness]
  Pick --> SCH[Scheme service]
  E & PRC & N & SCH --> R[Response composer<br/>adds provenance + tier + freshness]
  R --> X[Optional: AI plain-language summary<br/>numbers whitelisted from R]
  X --> OUT[Unified discovery view]
  R --> OUT
```

### 6.3 Data-flow diagram (level 1)

```mermaid
flowchart LR
  subgraph Sources
    S1[PMBJP list / Kendras]
    S2[NPPA prices]
    S3[Scheme pages - curated]
    S4[Pharmacy CSV / manual]
    S5[Citizen: search, requests, images]
  end
  S1 & S2 & S3 --> ING[Import jobs + provenance]
  S4 --> UPL[Upload validation + matching]
  ING --> STG[(staging tables)]
  UPL --> STG
  STG --> QA[Admin / data-quality review]
  QA --> CORE[(core tables)]
  CORE --> EQJ[Equivalence recompute]
  EQJ --> CORE
  S5 --> API[API]
  CORE --> API
  API --> LOG[(search logs · audit logs)]
  LOG --> AN[Analytics rollups]
  AN --> PHD[Pharmacy demand stats]
```

### 6.4 Authentication flow

```mermaid
sequenceDiagram
  participant B as Browser (PWA)
  participant API as API
  participant DB as Postgres
  B->>API: POST /auth/login {email, password}
  API->>DB: fetch user, verify Argon2id
  API->>DB: insert refresh_token (hashed, family_id)
  API-->>B: 200 {accessToken(15m)} + Set-Cookie refresh (HttpOnly, SameSite)
  B->>API: GET /pharmacies/:id/inventory (Bearer access)
  API->>API: verify JWT → policy canEditInventory()
  API-->>B: 200 data
  Note over B,API: access token expires
  B->>API: POST /auth/refresh (cookie + X-Requested-With)
  API->>DB: find hash; if already used → revoke family
  API->>DB: rotate: mark old used, insert new
  API-->>B: 200 {accessToken} + new cookie
```

### 6.5 Medicine-search workflow

```mermaid
flowchart TD
  A[Query: text / voice transcript / OCR text / barcode] --> B[Normalise: lowercase, strip punctuation,<br/>unit tokens 500 mg → 500mg, transliterate Hindi names]
  B --> C[Exact match on brand / generic / barcode]
  C -- found --> Z[Medicine candidates]
  C -- none --> D[pg_trgm similarity on brand + ingredient names]
  D --> E{score ≥ 0.45?}
  E -- yes --> Z
  E -- no --> F[Suggest 'Did you mean' + log as unfound query]
  Z --> G{Multiple strengths/forms?}
  G -- yes --> H[Ask user to pick exact strength + form]
  G -- no --> I[Return resolved medicine]
  H --> I
  I --> J[Fan out: equivalence · prices · nearby · schemes]
```

### 6.6 Medicine-equivalence workflow

```mermaid
flowchart TD
  A[Reference medicine R] --> B[Normalise R to canonical signature<br/>moiety IDs · salt IDs · strength per unit · form class · release · route]
  B --> C[Candidates: same moiety set]
  C --> D{For each candidate X: compare 8 parameters}
  D -- any required field missing --> TC[Tier C: blocked, reason MISSING_DATA]
  D -- moiety set differs --> TC
  D -- strength differs --> TC
  D -- form class differs --> TC
  D -- route differs --> TC
  D -- salt differs --> S{Reviewer-approved salt rule?}
  S -- no --> TC
  S -- yes --> TB
  D -- release profile differs --> TB[Tier B: needs review]
  D -- all 7 attributes equal --> P{Ingredient policy:<br/>NTI / never-interchange flag?}
  P -- never-interchange --> TB
  P -- NTI --> TB
  P -- clear --> V{Validated equivalence class<br/>approved by reviewer?}
  V -- yes --> TA[Tier A: validated]
  V -- no --> TB2[Tier B: pending validation]
  TA & TB & TB2 --> AU[(append to equivalence_decisions + audit)]
```

### 6.7 Pharmacy inventory workflow

```mermaid
flowchart TD
  A[Pharmacy signs up] --> B[Upload licence + identity + location pin]
  B --> C[Admin verification queue]
  C -- rejected --> R[Reason emailed · can resubmit]
  C -- approved --> D[Pharmacy VERIFIED]
  D --> E{Update method}
  E -- manual toggle/price --> F[Single-row update]
  E -- CSV/Excel --> G[Upload → file hash check → parse]
  G --> H[Row validation: price ≤ MRP · qty ≥ 0 · known columns]
  H --> I[Match rows to catalogue<br/>remembered SKU map → exact → fuzzy]
  I --> J[Preview: matched · ambiguous · rejected]
  J --> K[Owner confirms ambiguous rows]
  K --> L[Upsert inventory_items<br/>skip rows older than current confirmation]
  F --> L
  L --> M[last_confirmed_at = now]
  M --> N[Freshness label computed at read time]
```

### 6.8 AI / RAG workflow

```mermaid
flowchart TD
  Q[User question] --> G1[Input guard: length · PII mask · prompt-injection filter]
  G1 --> IN[Intent detection: MEDICINE_LOOKUP · PRICE · NEARBY · SCHEME_INFO · GENERAL_HEALTH · OUT_OF_SCOPE]
  IN -- MEDICINE / PRICE / NEARBY --> T[Deterministic tools: DB services]
  IN -- SCHEME_INFO / PMBJP_FAQ --> R[Hybrid retrieval over approved chunks<br/>vector + keyword + metadata filter]
  IN -- GENERAL_HEALTH / dosing / diagnosis --> REF[Refuse + safety message + suggest pharmacist/doctor]
  R --> RR{Top score ≥ threshold<br/>and ≥ 1 approved source?}
  RR -- no --> REF2[Say 'not found in verified sources' + link to official portal]
  RR -- yes --> CTX[Build context with source IDs]
  T --> CTX
  CTX --> LLM[Gemini: JSON {answer, citations, confidence}]
  LLM --> V[Output validator: every claim cited · numbers ⊆ tool/context numbers · no banned phrases]
  V -- fail --> REF2
  V -- pass --> OUT[Answer + source cards + disclaimer + timestamp]
```

---

## 7. Database schema and ER diagram

### 7.1 Design principles

1. **Normalise the clinical core** (ingredients, salts, compositions) — equivalence depends on exact per-ingredient data.
2. **Denormalise only for read paths**, and only into derived tables that can be rebuilt (`equivalence_classes`, search views).
3. **Every externally sourced row carries provenance** (`source_id`, `source_version`, `fetched_at`).
4. **Freshness is derived, never stored as a label.** Store `last_confirmed_at`; compute Fresh/Aging/Stale at read time from a config policy.
5. **Append-only audit and decision tables** (no UPDATE/DELETE grants to the app role).
6. **UUID v7** (time-ordered) primary keys for write-heavy tables; small integer keys for reference tables.
7. **Money as integer paise** (`price_paise`), never floats.
8. **Soft delete** (`deleted_at`) for user-visible entities; hard delete only via retention jobs.

### 7.2 Mandatory MVP tables vs future tables

| Domain | MVP (P0) | Later |
|---|---|---|
| Medicine | `manufacturers`, `ingredients`, `salt_forms`, `dosage_forms`, `medicines`, `medicine_compositions`, `medicine_aliases` | `product_barcodes` (P2), `medicine_classifications` (ATC, P2), `nlem_flags` |
| Equivalence | `equivalence_classes`, `alternative_mappings`, `ingredient_policies`, `salt_interchange_rules`, `equivalence_decisions`, `review_tasks` | `rule_versions` detail, `clinical_references` (P2) |
| Pharmacy | `pharmacies`, `pharmacy_members`, `pharmacy_documents`, `inventory_items`, `inventory_uploads`, `inventory_upload_rows`, `pharmacy_sku_map` | `inventory_price_history` (P1), `sales_snapshots` (P3) |
| Prices | `official_prices` | `price_observations` (P3 trends) |
| User | `users`, `refresh_tokens` | `user_consents` (P1), `saved_prescriptions` (P2), `notification_prefs` (P1) |
| Requests | — | `medicine_requests`, `request_deliveries`, `request_responses`, `reservations`, `notifications` (all P1) |
| Schemes | — | `schemes`, `scheme_eligibility_items`, `scheme_documents`, `scheme_sources` (P1) |
| AI / data | `search_logs`, `audit_logs`, `data_sources`, `import_batches` | `ai_conversations`, `ai_messages`, `doc_chunks` (pgvector), `ocr_extractions` (P2), `dq_findings` (P3), `forecast_runs` (P3) |

≈ 24 tables for MVP; ≈ 38 at full scope. The deck's "11 entities" are the domain headings; the extra tables are provenance, audit, review and operational necessities.

### 7.3 ER diagram (full scope; MVP subset marked in §7.2)

```mermaid
erDiagram
  users ||--o{ refresh_tokens : has
  users ||--o{ pharmacy_members : "belongs to"
  pharmacies ||--o{ pharmacy_members : has
  pharmacies ||--o{ pharmacy_documents : has
  pharmacies ||--o{ inventory_items : stocks
  pharmacies ||--o{ inventory_uploads : receives
  inventory_uploads ||--o{ inventory_upload_rows : contains
  pharmacies ||--o{ pharmacy_sku_map : remembers
  medicines ||--o{ inventory_items : "stocked as"
  medicines ||--o{ pharmacy_sku_map : "mapped to"
  manufacturers ||--o{ medicines : makes
  dosage_forms ||--o{ medicines : classifies
  medicines ||--o{ medicine_compositions : "composed of"
  ingredients ||--o{ medicine_compositions : "active in"
  salt_forms ||--o{ medicine_compositions : "as salt"
  medicines ||--o{ medicine_aliases : "also known as"
  medicines ||--o{ product_barcodes : "identified by"
  medicines }o--|| equivalence_classes : "member of"
  medicines ||--o{ alternative_mappings : "source"
  medicines ||--o{ alternative_mappings : "target"
  ingredients ||--o{ ingredient_policies : governed
  salt_forms ||--o{ salt_interchange_rules : "from/to"
  equivalence_classes ||--o{ review_tasks : "reviewed via"
  alternative_mappings ||--o{ review_tasks : "reviewed via"
  users ||--o{ review_tasks : "assigned"
  medicines ||--o{ official_prices : "priced by"
  data_sources ||--o{ import_batches : produces
  import_batches ||--o{ official_prices : provenance
  users ||--o{ medicine_requests : creates
  medicines ||--o{ medicine_requests : about
  medicine_requests ||--o{ request_deliveries : "sent to"
  pharmacies ||--o{ request_deliveries : receives
  request_deliveries ||--o| request_responses : "answered by"
  users ||--o{ reservations : makes
  inventory_items ||--o{ reservations : "held"
  users ||--o{ notifications : receives
  schemes ||--o{ scheme_eligibility_items : has
  schemes ||--o{ scheme_documents : requires
  schemes ||--o{ scheme_sources : "cites"
  scheme_sources ||--o{ doc_chunks : "chunked into"
  users ||--o{ ai_conversations : has
  ai_conversations ||--o{ ai_messages : contains
  users ||--o{ ocr_extractions : uploads
  users ||--o{ audit_logs : acts
  medicines ||--o{ equivalence_decisions : "evaluated"
```

### 7.4 Core DDL (PostgreSQL). Prisma models mirror this; PostGIS, trigram and vector columns use `Unsupported(...)` + raw SQL migrations.

```sql
-- 000_extensions.sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pgcrypto;          -- gen_random_uuid()
-- P2: CREATE EXTENSION IF NOT EXISTS vector;

-- ===== Enums =====
CREATE TYPE user_role        AS ENUM ('CITIZEN','PHARMACY_OWNER','PHARMACY_STAFF','CLINICAL_REVIEWER','ADMIN');
CREATE TYPE pharmacy_kind    AS ENUM ('PARTNER','DIRECTORY','JAN_AUSHADHI_KENDRA');
CREATE TYPE verify_status    AS ENUM ('PENDING','VERIFIED','REJECTED','SUSPENDED');
CREATE TYPE stock_status     AS ENUM ('IN_STOCK','LOW','OUT','UNKNOWN');
CREATE TYPE release_profile  AS ENUM ('IR','SR','ER','XR','CR','MR','DR','EC','ODT','UNSPECIFIED');
CREATE TYPE route_admin      AS ENUM ('ORAL','TOPICAL','INJECTABLE_IV','INJECTABLE_IM','INJECTABLE_SC','OPHTHALMIC','OTIC','NASAL','INHALATION','RECTAL','VAGINAL','SUBLINGUAL','OTHER');
CREATE TYPE equiv_tier       AS ENUM ('A','B','C');
CREATE TYPE review_status    AS ENUM ('PENDING','APPROVED','REJECTED','NEEDS_INFO');
CREATE TYPE price_source     AS ENUM ('MRP_PUBLISHED','NPPA_CEILING','PMBJP_CATALOGUE');

-- ===== Reference =====
CREATE TABLE manufacturers (
  id            serial PRIMARY KEY,
  name          text NOT NULL,
  name_norm     text GENERATED ALWAYS AS (lower(unaccent(name))) STORED,
  country       text DEFAULT 'IN',
  verified      boolean NOT NULL DEFAULT false,
  UNIQUE (name_norm)
);

CREATE TABLE ingredients (            -- active MOIETY (e.g., metformin), not the salt
  id            serial PRIMARY KEY,
  inn_name      text NOT NULL,        -- International Nonproprietary Name
  inn_norm      text GENERATED ALWAYS AS (lower(unaccent(inn_name))) STORED,
  atc_code      text,
  UNIQUE (inn_norm)
);

CREATE TABLE salt_forms (             -- e.g., hydrochloride, besylate, sodium, anhydrous
  id            serial PRIMARY KEY,
  name          text NOT NULL,
  UNIQUE (name)
);

CREATE TABLE dosage_forms (           -- normalised classes drive equivalence
  id            serial PRIMARY KEY,
  name          text NOT NULL UNIQUE,         -- 'Tablet', 'Film-coated tablet', 'Capsule', 'Oral suspension'...
  form_class    text NOT NULL,                -- 'TABLET','CAPSULE','ORAL_LIQUID','INJECTION','CREAM'...
  strength_basis text NOT NULL                -- 'PER_UNIT','PER_5ML','PER_ML','PER_GRAM'
);

-- ===== Medicines (sellable products) =====
CREATE TABLE medicines (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name       text NOT NULL,
  is_generic       boolean NOT NULL DEFAULT false,   -- true for unbranded/PMBJP generic entries
  manufacturer_id  int REFERENCES manufacturers(id),
  dosage_form_id   int NOT NULL REFERENCES dosage_forms(id),
  release_profile  release_profile NOT NULL DEFAULT 'UNSPECIFIED',
  route            route_admin NOT NULL,
  pack_size        int,                              -- units per pack
  pack_unit        text,                             -- 'tablets','ml','strip'
  mrp_paise        int CHECK (mrp_paise > 0),        -- last known published MRP per pack
  pmbjp_drug_code  text UNIQUE,                      -- from PMBJP list when present
  equivalence_key  text,                             -- hash of canonical signature (§8.3); NULL if data incomplete
  class_id         uuid,                             -- FK added below
  data_status      text NOT NULL DEFAULT 'DRAFT'
                   CHECK (data_status IN ('DRAFT','COMPLETE','VERIFIED','DEPRECATED')),
  source_id        int,                              -- FK to data_sources
  search_text      text,                             -- brand + ingredient names for trigram
  deleted_at       timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX medicines_brand_trgm  ON medicines USING gin (lower(brand_name) gin_trgm_ops);
CREATE INDEX medicines_search_trgm ON medicines USING gin (search_text gin_trgm_ops);
CREATE INDEX medicines_eqkey       ON medicines (equivalence_key) WHERE equivalence_key IS NOT NULL;
CREATE INDEX medicines_class       ON medicines (class_id);

CREATE TABLE medicine_compositions (  -- one row per active ingredient in a medicine
  id               bigserial PRIMARY KEY,
  medicine_id      uuid NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  ingredient_id    int  NOT NULL REFERENCES ingredients(id),
  salt_form_id     int  REFERENCES salt_forms(id),   -- NULL = not applicable (e.g., paracetamol)
  salt_unknown     boolean NOT NULL DEFAULT false,   -- true = source did not state salt → blocks Tier A
  strength_value   numeric(12,4) NOT NULL CHECK (strength_value > 0),
  strength_unit    text NOT NULL CHECK (strength_unit IN ('mg','mcg','g','IU','ml','%','mEq','mmol')),
  per_basis        text NOT NULL DEFAULT 'PER_UNIT', -- PER_UNIT | PER_5ML | PER_ML | PER_GRAM
  expressed_as     text NOT NULL DEFAULT 'SALT'      -- 'SALT' or 'BASE' (e.g., "as metoprolol base")
                   CHECK (expressed_as IN ('SALT','BASE')),
  UNIQUE (medicine_id, ingredient_id)
);
CREATE INDEX comp_ingredient ON medicine_compositions (ingredient_id);

CREATE TABLE medicine_aliases (       -- spelling variants, Hindi/transliterated names
  id           bigserial PRIMARY KEY,
  medicine_id  uuid NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  alias        text NOT NULL,
  lang         text NOT NULL DEFAULT 'en'
);
CREATE INDEX alias_trgm ON medicine_aliases USING gin (lower(alias) gin_trgm_ops);

-- ===== Equivalence =====
CREATE TABLE equivalence_classes (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  equivalence_key text NOT NULL UNIQUE,              -- same hash as medicines.equivalence_key
  status         review_status NOT NULL DEFAULT 'PENDING',
  rule_version   int NOT NULL,
  approved_by    uuid REFERENCES users(id),
  approved_at    timestamptz,
  notes          text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE medicines ADD CONSTRAINT medicines_class_fk
  FOREIGN KEY (class_id) REFERENCES equivalence_classes(id);

CREATE TABLE ingredient_policies (    -- parameter #8 "clinical validation rule" lives here
  id               serial PRIMARY KEY,
  ingredient_id    int NOT NULL REFERENCES ingredients(id),
  nti              boolean NOT NULL DEFAULT false,   -- narrow therapeutic index
  never_interchange boolean NOT NULL DEFAULT false,  -- always require clinician decision
  require_same_manufacturer boolean NOT NULL DEFAULT false,
  note             text,
  approved_by      uuid NOT NULL REFERENCES users(id),
  approved_at      timestamptz NOT NULL DEFAULT now(),
  rule_version     int NOT NULL,
  UNIQUE (ingredient_id, rule_version)
);

CREATE TABLE salt_interchange_rules ( -- reviewer-approved exceptions only
  id             serial PRIMARY KEY,
  ingredient_id  int NOT NULL REFERENCES ingredients(id),
  salt_from_id   int NOT NULL REFERENCES salt_forms(id),
  salt_to_id     int NOT NULL REFERENCES salt_forms(id),
  max_tier       equiv_tier NOT NULL DEFAULT 'B',    -- never allows 'A' unless reviewer sets it
  approved_by    uuid NOT NULL REFERENCES users(id),
  approved_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ingredient_id, salt_from_id, salt_to_id)
);

CREATE TABLE alternative_mappings (   -- explicit Tier B edges (Tier A = class membership; Tier C never stored)
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id      uuid NOT NULL REFERENCES medicines(id),
  target_id      uuid NOT NULL REFERENCES medicines(id),
  tier           equiv_tier NOT NULL CHECK (tier IN ('A','B')),
  reason_codes   text[] NOT NULL,                    -- e.g., {'RELEASE_PROFILE_DIFFERS'}
  rule_version   int NOT NULL,
  status         review_status NOT NULL DEFAULT 'PENDING',
  approved_by    uuid REFERENCES users(id),
  approved_at    timestamptz,
  CHECK (source_id <> target_id),
  UNIQUE (source_id, target_id)
);
CREATE INDEX altmap_source ON alternative_mappings (source_id, tier);

CREATE TABLE equivalence_decisions (  -- append-only audit of every computed decision (sampled in prod)
  id             bigserial PRIMARY KEY,
  reference_id   uuid NOT NULL,
  candidate_id   uuid NOT NULL,
  tier           equiv_tier NOT NULL,
  reason_codes   text[] NOT NULL,
  rule_version   int NOT NULL,
  input_hash     text NOT NULL,                      -- hash of normalised signatures
  engine_version text NOT NULL,
  decided_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE review_tasks (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind           text NOT NULL CHECK (kind IN ('CLASS_APPROVAL','TIER_B_EDGE','SALT_RULE','POLICY','DATA_FIX')),
  ref_id         text NOT NULL,                      -- id of the class/edge/etc.
  status         review_status NOT NULL DEFAULT 'PENDING',
  assigned_to    uuid REFERENCES users(id),
  decision_note  text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  decided_at     timestamptz
);

-- ===== Users =====
CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          citext UNIQUE,                      -- CREATE EXTENSION citext
  password_hash  text,                               -- Argon2id; NULL for OAuth-only
  google_sub     text UNIQUE,
  full_name      text,
  role           user_role NOT NULL DEFAULT 'CITIZEN',
  language       text NOT NULL DEFAULT 'en',
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  last_login_at  timestamptz
);

CREATE TABLE refresh_tokens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id   uuid NOT NULL,
  token_hash  text NOT NULL UNIQUE,
  used_at     timestamptz,
  revoked_at  timestamptz,
  expires_at  timestamptz NOT NULL,
  user_agent  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX rt_user ON refresh_tokens (user_id, family_id);

-- ===== Pharmacy =====
CREATE TABLE pharmacies (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind            pharmacy_kind NOT NULL DEFAULT 'PARTNER',
  name            text NOT NULL,
  address_line    text,
  pincode         text,
  district        text,
  state           text,
  phone           text,
  location        geography(Point,4326) NOT NULL,
  location_source text NOT NULL DEFAULT 'MANUAL_PIN'
                  CHECK (location_source IN ('MANUAL_PIN','OSM','PMBJP_GEOCODED','PINCODE_CENTROID')),
  opening_hours   jsonb,                             -- {"mon":[["09:00","22:00"]],...}
  timezone        text NOT NULL DEFAULT 'Asia/Kolkata',
  drug_licence_no text,
  verify_status   verify_status NOT NULL DEFAULT 'PENDING',
  verified_at     timestamptz,
  verified_by     uuid REFERENCES users(id),
  external_ref    text,                              -- OSM id or PMBJP Kendra code
  source_id       int,
  deleted_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pharmacies_loc_gist ON pharmacies USING gist (location);
CREATE INDEX pharmacies_kind_ver ON pharmacies (kind, verify_status);
CREATE UNIQUE INDEX pharmacies_ext ON pharmacies (kind, external_ref) WHERE external_ref IS NOT NULL;

CREATE TABLE pharmacy_members (
  pharmacy_id uuid REFERENCES pharmacies(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES users(id) ON DELETE CASCADE,
  member_role text NOT NULL CHECK (member_role IN ('OWNER','STAFF')),
  PRIMARY KEY (pharmacy_id, user_id)
);

CREATE TABLE pharmacy_documents (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id  uuid NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  doc_type     text NOT NULL CHECK (doc_type IN ('DRUG_LICENCE','ID_PROOF','SHOP_PHOTO','GST')),
  storage_key  text NOT NULL,
  sha256       text NOT NULL,
  uploaded_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE inventory_items (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id        uuid NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  medicine_id        uuid NOT NULL REFERENCES medicines(id),
  status             stock_status NOT NULL DEFAULT 'UNKNOWN',
  quantity           int CHECK (quantity >= 0),
  price_paise        int CHECK (price_paise > 0),    -- store-reported price per pack
  last_confirmed_at  timestamptz NOT NULL DEFAULT now(),  -- when store last said "this is true"
  updated_at         timestamptz NOT NULL DEFAULT now(),
  updated_by         uuid REFERENCES users(id),
  update_source      text NOT NULL DEFAULT 'MANUAL' CHECK (update_source IN ('MANUAL','CSV','API')),
  UNIQUE (pharmacy_id, medicine_id)
);
CREATE INDEX inv_med_instock ON inventory_items (medicine_id, last_confirmed_at DESC)
  WHERE status IN ('IN_STOCK','LOW');

CREATE TABLE inventory_uploads (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pharmacy_id   uuid NOT NULL REFERENCES pharmacies(id),
  uploaded_by   uuid NOT NULL REFERENCES users(id),
  file_sha256   text NOT NULL,
  storage_key   text NOT NULL,
  status        text NOT NULL DEFAULT 'QUEUED'
                CHECK (status IN ('QUEUED','PROCESSING','NEEDS_REVIEW','COMMITTED','FAILED','DUPLICATE')),
  total_rows    int, matched_rows int, ambiguous_rows int, rejected_rows int,
  created_at    timestamptz NOT NULL DEFAULT now(),
  committed_at  timestamptz,
  UNIQUE (pharmacy_id, file_sha256)                  -- identical file = idempotent no-op
);

CREATE TABLE inventory_upload_rows (
  id            bigserial PRIMARY KEY,
  upload_id     uuid NOT NULL REFERENCES inventory_uploads(id) ON DELETE CASCADE,
  row_no        int NOT NULL,
  raw           jsonb NOT NULL,
  medicine_id   uuid REFERENCES medicines(id),
  match_method  text CHECK (match_method IN ('SKU_MAP','EXACT','FUZZY','MANUAL')),
  match_score   numeric(4,3),
  state         text NOT NULL CHECK (state IN ('MATCHED','AMBIGUOUS','REJECTED','COMMITTED')),
  error_codes   text[]
);

CREATE TABLE pharmacy_sku_map (        -- "remember my naming"
  pharmacy_id   uuid REFERENCES pharmacies(id) ON DELETE CASCADE,
  external_sku  text NOT NULL,
  medicine_id   uuid NOT NULL REFERENCES medicines(id),
  PRIMARY KEY (pharmacy_id, external_sku)
);

-- ===== Official prices & provenance =====
CREATE TABLE data_sources (
  id            serial PRIMARY KEY,
  code          text NOT NULL UNIQUE,                -- 'PMBJP_PRODUCTS','NPPA_CEILING','OSM_PHARMACY','PMBJP_KENDRAS'
  name          text NOT NULL,
  url           text,
  licence_note  text,
  trust_level   text NOT NULL CHECK (trust_level IN ('OFFICIAL','PARTNER','CROWD','DERIVED'))
);

CREATE TABLE import_batches (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id     int NOT NULL REFERENCES data_sources(id),
  source_version text,                               -- e.g., "as on 31-12-2025"
  file_sha256   text,
  row_count     int,
  imported_by   uuid REFERENCES users(id),
  imported_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE official_prices (
  id            bigserial PRIMARY KEY,
  medicine_id   uuid NOT NULL REFERENCES medicines(id),
  price_kind    price_source NOT NULL,
  price_paise   int NOT NULL CHECK (price_paise > 0),
  per_pack      text,                                -- "10 tablets"
  effective_from date,
  batch_id      uuid NOT NULL REFERENCES import_batches(id),
  is_current    boolean NOT NULL DEFAULT true
);
CREATE INDEX op_med_current ON official_prices (medicine_id, price_kind) WHERE is_current;

-- ===== Logs =====
CREATE TABLE search_logs (
  id            bigserial PRIMARY KEY,
  q_norm        text NOT NULL,
  input_mode    text NOT NULL CHECK (input_mode IN ('TEXT','VOICE','OCR','BARCODE')),
  resolved_medicine_id uuid,
  result_count  int NOT NULL,
  lang          text,
  approx_cell   text,                                -- coarse geohash (≈5 km), NOT precise location
  user_id       uuid,                                -- NULL for anonymous
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sl_time ON search_logs (created_at);

CREATE TABLE audit_logs (
  id          bigserial PRIMARY KEY,
  actor_id    uuid,
  actor_role  user_role,
  action      text NOT NULL,                         -- 'PHARMACY_VERIFIED','CLASS_APPROVED','INVENTORY_BULK_COMMIT'...
  entity      text NOT NULL,
  entity_id   text NOT NULL,
  before      jsonb,
  after       jsonb,
  ip_hash     text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
REVOKE UPDATE, DELETE ON audit_logs, equivalence_decisions FROM app_user;  -- append-only
```

### 7.5 Phase-2 / Phase-3 tables (DDL sketches)

```sql
-- Requests, reservations, notifications (P1)
CREATE TABLE medicine_requests (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id),
  medicine_id   uuid NOT NULL REFERENCES medicines(id),
  fuzzed_origin geography(Point,4326) NOT NULL,      -- jittered ~300–500 m; exact location never stored
  radius_m      int NOT NULL CHECK (radius_m BETWEEN 500 AND 5000),
  status        text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','FULFILLED','EXPIRED','CANCELLED')),
  expires_at    timestamptz NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX req_open_geo ON medicine_requests USING gist (fuzzed_origin) WHERE status='OPEN';

CREATE TABLE request_deliveries (
  request_id   uuid REFERENCES medicine_requests(id) ON DELETE CASCADE,
  pharmacy_id  uuid REFERENCES pharmacies(id),
  delivered_at timestamptz NOT NULL DEFAULT now(),
  seen_at      timestamptz,
  PRIMARY KEY (request_id, pharmacy_id)
);
CREATE TABLE request_responses (
  request_id   uuid, pharmacy_id uuid,
  has_stock    boolean NOT NULL,
  price_paise  int CHECK (price_paise > 0),
  note         text, responded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (request_id, pharmacy_id),
  FOREIGN KEY (request_id, pharmacy_id) REFERENCES request_deliveries(request_id, pharmacy_id)
);
CREATE TABLE reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  inventory_item_id uuid NOT NULL REFERENCES inventory_items(id),
  quantity int NOT NULL CHECK (quantity BETWEEN 1 AND 20),
  status text NOT NULL DEFAULT 'REQUESTED'
         CHECK (status IN ('REQUESTED','ACCEPTED','DECLINED','EXPIRED','COLLECTED','CANCELLED')),
  hold_until timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE notifications (
  id bigserial PRIMARY KEY, user_id uuid NOT NULL REFERENCES users(id),
  type text NOT NULL, payload jsonb NOT NULL, read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Government schemes (P1)
CREATE TABLE schemes (
  id serial PRIMARY KEY, code text UNIQUE NOT NULL,   -- 'PMBJP','PMJAY','UP-FREE-DRUGS'
  level text CHECK (level IN ('CENTRAL','STATE')), state text,
  title jsonb NOT NULL,        -- {"en": "...", "hi": "..."}
  summary jsonb NOT NULL, benefits jsonb, steps jsonb,
  official_url text NOT NULL, last_verified_at date NOT NULL,
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','PUBLISHED','ARCHIVED'))
);
CREATE TABLE scheme_eligibility_items (
  id serial PRIMARY KEY, scheme_id int REFERENCES schemes(id) ON DELETE CASCADE,
  text jsonb NOT NULL, is_checklist_only boolean NOT NULL DEFAULT true, sort int
);
CREATE TABLE scheme_documents (
  id serial PRIMARY KEY, scheme_id int REFERENCES schemes(id) ON DELETE CASCADE,
  name jsonb NOT NULL, mandatory boolean NOT NULL DEFAULT true
);
CREATE TABLE scheme_sources (
  id serial PRIMARY KEY, scheme_id int REFERENCES schemes(id),
  url text NOT NULL, title text, fetched_at timestamptz, content_sha256 text,
  approved_by uuid REFERENCES users(id)
);

-- AI (P2)
CREATE TABLE doc_chunks (
  id bigserial PRIMARY KEY, source_id int REFERENCES scheme_sources(id),
  chunk_index int, content text NOT NULL, lang text,
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('simple', content)) STORED,
  embedding vector(768), metadata jsonb
);
CREATE INDEX chunks_hnsw ON doc_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX chunks_tsv  ON doc_chunks USING gin (tsv);
CREATE TABLE ai_conversations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid,
  lang text, created_at timestamptz DEFAULT now());
CREATE TABLE ai_messages (id bigserial PRIMARY KEY, conversation_id uuid REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role text CHECK (role IN ('user','assistant','tool')), content text, intent text,
  retrieved_chunk_ids bigint[], tool_calls jsonb, refusal boolean DEFAULT false,
  model text, latency_ms int, created_at timestamptz DEFAULT now());
CREATE TABLE ocr_extractions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid,
  image_key text, raw_text text, candidates jsonb, confirmed_medicine_id uuid,
  confirmed_at timestamptz, expires_at timestamptz NOT NULL);
```

### 7.6 Key indexes and constraints (summary)

| Purpose | Index / constraint |
|---|---|
| Typo-tolerant search | GIN `gin_trgm_ops` on `lower(brand_name)`, `search_text`, `alias` |
| Radius search | GiST on `pharmacies.location` (`geography`) + `ST_DWithin(location, point, metres)` |
| Nearby + in stock | Partial index `inv_med_instock`; join on `pharmacy_id` |
| One price per pharmacy/medicine | `UNIQUE (pharmacy_id, medicine_id)` |
| Idempotent uploads | `UNIQUE (pharmacy_id, file_sha256)` |
| Official price lookup | Partial index `WHERE is_current` |
| Equivalence lookup | `medicines(equivalence_key)`, `alternative_mappings(source_id, tier)` |
| Referential safety | All FKs `ON DELETE` explicit; clinical tables never cascade from reference tables |
| Money sanity | `CHECK (price_paise > 0)`; **application-level** rule: store price ≤ MRP |

### 7.7 Normalisation decisions

- **Compositions are 3NF** (one row per medicine × ingredient). Combination ratio is *derived* from the strengths, not stored separately (storing both would allow contradictions). The engine still treats "ratio" as parameter #3 by comparing normalised strength vectors.
- **Salt and ingredient are separate tables** so "metoprolol tartrate" ≠ "metoprolol succinate" is expressible, and so the moiety can be matched when a reviewer-approved salt rule exists.
- **`dosage_forms.form_class`** collapses cosmetic variants (e.g., "Tablet" vs "Film-coated tablet") into one class when pharmacists agree they are interchangeable, while keeping the specific form for display.
- **`equivalence_classes` is denormalised on purpose**: it lets "give me all Tier A alternatives" be a single indexed lookup, avoiding O(n²) edge storage.
- **`search_text`** is a controlled denormalisation (brand + ingredient names + aliases) rebuilt by a trigger or job for fast trigram search.

### 7.8 Sample records

```sql
INSERT INTO ingredients (inn_name) VALUES ('paracetamol'), ('metformin');
INSERT INTO salt_forms (name) VALUES ('hydrochloride');
INSERT INTO dosage_forms (name, form_class, strength_basis) VALUES ('Tablet','TABLET','PER_UNIT');

-- Reference brand (illustrative names)
INSERT INTO medicines (brand_name, dosage_form_id, release_profile, route, pack_size, pack_unit, mrp_paise, data_status)
VALUES ('ExampleBrand 500', 1, 'IR', 'ORAL', 10, 'tablets', 3000, 'COMPLETE');
-- Composition: paracetamol 500 mg per tablet, no salt
INSERT INTO medicine_compositions (medicine_id, ingredient_id, salt_form_id, strength_value, strength_unit)
VALUES ('<id-above>', 1, NULL, 500, 'mg');

-- Metformin is a salt: must record hydrochloride, else salt_unknown=true and Tier A is blocked
INSERT INTO medicine_compositions (medicine_id, ingredient_id, salt_form_id, strength_value, strength_unit)
VALUES ('<metformin-med-id>', 2, 1, 500, 'mg');
```

### 7.9 Migration strategy

- **Prisma Migrate** for relational schema; extension creation, GiST/GIN/HNSW indexes, generated columns and `REVOKE` statements go in hand-written SQL migrations committed under `packages/db/migrations/` and run by the same pipeline.
- **Forward-only, backward-compatible** migrations (expand → migrate data → contract) so rollbacks of the application do not require rolling back the schema.
- **Environments:** `dev` (local Docker), `staging` (separate DB), `prod`. CI runs `prisma migrate deploy` against an ephemeral Postgres+PostGIS container before tests.
- **Seed layers:** `seed:ref` (dosage forms, salt forms, data sources), `seed:official` (PMBJP/NPPA import), `seed:demo` (clearly labelled demo pharmacies and inventory, `kind=PARTNER` with `[DEMO]` prefix and a persistent banner in the UI).
- **Prod data changes** go through admin import jobs with `import_batches` provenance — no ad-hoc SQL edits.
- **Roles:** `app_user` (CRUD without DDL; no UPDATE/DELETE on append-only tables), `migrator` (DDL), `ai_reader` (SELECT on whitelisted views only), `analytics_ro`.

---

## 8. Medicine Equivalence Engine design

This is the most safety-critical module. Principles: **deterministic, explainable, versioned, conservative, auditable.** When in doubt the answer is *less* equivalent, never more.

### 8.1 Hard rules

1. **No LLM is imported by, or called from, the engine.** CI check: `packages/equivalence-engine/package.json` has zero dependencies on AI packages; ESLint rule forbids importing `@medifind/ai`.
2. **Attribute matching alone never produces Tier A.** All 7 comparable attributes matching yields only a *candidate*; Tier A additionally requires a reviewer-approved class (parameter #8) **and** no policy block.
3. **Unknown ≠ equal.** Any missing/`UNSPECIFIED`/`salt_unknown` attribute on either side forces Tier C (reason `MISSING_DATA`).
4. **Tier C is never returned to citizens as a substitute.** The public API has no Tier C field; admin-only debug endpoint explains why a pair was blocked.
5. **Every decision records `rule_version` and `engine_version`.** A rule change bumps `rule_version` and triggers recompute; old classes become `PENDING` if their inputs changed.

### 8.2 The eight parameters and how each is represented

| # | Parameter | Stored as | Normalisation | Comparison |
|---|---|---|---|---|
| 1 | Active ingredient(s) | set of `ingredient_id` | INN-normalised; combination = sorted set | Sets must be **identical** |
| 2 | Exact salt form | `salt_form_id` per ingredient (+ `expressed_as` SALT/BASE) | Canonical salt names; hydrates kept distinct (e.g., anhydrous vs monohydrate are different IDs) | Equal per ingredient; unknown ⇒ Tier C |
| 3 | Combination ratio | derived from strengths | Reduce to ratios of normalised strengths | Implied by #4, checked explicitly to catch data errors |
| 4 | Individual strength | `(value, unit, per_basis)` per ingredient | Convert to canonical unit (mg; mcg→mg ÷1000; g→mg ×1000); `per_basis` normalised to per-unit or per-mL | Equal after normalisation (exact decimal compare, no floats) |
| 5 | Dosage form | `dosage_forms.form_class` | Reviewer-maintained mapping | Same `form_class` |
| 6 | Release profile | enum `IR/SR/ER/XR/CR/MR/DR/EC/ODT` | Aliases mapped (e.g., "Retard", "Prolonged release") by alias table | Equal ⇒ pass; different ⇒ Tier B (or C if policy says never-interchange) |
| 7 | Route of administration | enum `route_admin` | Controlled vocabulary | Must be identical |
| 8 | Clinical validation rule | `ingredient_policies`, `salt_interchange_rules`, `equivalence_classes.status` | Versioned, reviewer-approved | Gate for Tier A |

### 8.3 Canonical signature and equivalence key

```ts
// packages/equivalence-engine/src/signature.ts
export interface IngredientPart {
  ingredientId: number;
  saltFormId: number | null;      // null only if the ingredient has no salt (explicitly known)
  saltUnknown: boolean;
  strengthMg: string;             // decimal string, canonical mg per basis
  perBasis: 'PER_UNIT' | 'PER_5ML' | 'PER_ML' | 'PER_GRAM';
  expressedAs: 'SALT' | 'BASE';
}
export interface Signature {
  parts: IngredientPart[];        // sorted by ingredientId
  formClass: string;
  release: ReleaseProfile;
  route: Route;
}

export function toSignature(m: MedicineRecord): Signature | { error: 'MISSING_DATA'; fields: string[] } { /* ... */ }

export function equivalenceKey(s: Signature): string {
  // stable JSON → sha256 → hex. Order and formatting are fixed so the hash is reproducible.
  return sha256(stableStringify(s));
}
```

Two medicines with the same `equivalenceKey` share **all seven attribute dimensions**. The key only groups candidates; it never grants Tier A.

### 8.4 Matching algorithm

```ts
// packages/equivalence-engine/src/compare.ts
export type Tier = 'A' | 'B' | 'C';
export type Reason =
  | 'MISSING_DATA' | 'INGREDIENT_SET_DIFFERS' | 'SALT_DIFFERS' | 'SALT_UNKNOWN'
  | 'STRENGTH_DIFFERS' | 'RATIO_DIFFERS' | 'FORM_CLASS_DIFFERS' | 'ROUTE_DIFFERS'
  | 'RELEASE_PROFILE_DIFFERS' | 'NTI_REQUIRES_REVIEW' | 'NEVER_INTERCHANGE'
  | 'CLASS_NOT_APPROVED' | 'SALT_RULE_APPLIES' | 'EXACT_MATCH_APPROVED';

export interface Decision { tier: Tier; reasons: Reason[]; ruleVersion: number; engineVersion: string; }

export function compare(ref: Signature, cand: Signature, ctx: RuleContext): Decision {
  const reasons: Reason[] = [];

  // 1. Guard: unknowns
  if (hasMissing(ref) || hasMissing(cand)) return C(['MISSING_DATA'], ctx);

  // 2. Ingredient set (#1)
  if (!sameSet(ref.parts.map(p => p.ingredientId), cand.parts.map(p => p.ingredientId)))
    return C(['INGREDIENT_SET_DIFFERS'], ctx);

  // 3. Route (#7) and form class (#5) — hard blocks
  if (ref.route !== cand.route) return C(['ROUTE_DIFFERS'], ctx);
  if (ref.formClass !== cand.formClass) return C(['FORM_CLASS_DIFFERS'], ctx);

  // 4. Strength (#4) and ratio (#3) — hard blocks; exact decimal compare
  for (const rp of ref.parts) {
    const cp = cand.parts.find(p => p.ingredientId === rp.ingredientId)!;
    if (rp.perBasis !== cp.perBasis || !decEq(rp.strengthMg, cp.strengthMg)) return C(['STRENGTH_DIFFERS'], ctx);
    if (rp.expressedAs !== cp.expressedAs) return C(['STRENGTH_DIFFERS'], ctx); // salt vs base expression
  }
  if (!ratioEq(ref.parts, cand.parts)) return C(['RATIO_DIFFERS'], ctx);

  // 5. Salt (#2) — blocks unless a reviewer-approved interchange rule exists
  let capB = false;
  for (const rp of ref.parts) {
    const cp = cand.parts.find(p => p.ingredientId === rp.ingredientId)!;
    if (rp.saltFormId !== cp.saltFormId) {
      const rule = ctx.saltRule(rp.ingredientId, rp.saltFormId, cp.saltFormId);
      if (!rule) return C(['SALT_DIFFERS'], ctx);
      capB = true; reasons.push('SALT_RULE_APPLIES');       // rule.maxTier is 'B' by default
    }
  }

  // 6. Policy (#8, part 1): per-ingredient safety flags
  for (const p of ref.parts) {
    const pol = ctx.policy(p.ingredientId);
    if (pol?.neverInterchange) { reasons.push('NEVER_INTERCHANGE'); capB = true; }
    else if (pol?.nti)         { reasons.push('NTI_REQUIRES_REVIEW'); capB = true; }
  }

  // 7. Release profile (#6)
  if (ref.release !== cand.release) { reasons.push('RELEASE_PROFILE_DIFFERS'); capB = true; }

  // 8. Tier assignment (#8, part 2): needs an approved class for Tier A
  if (capB) return { tier: 'B', reasons, ruleVersion: ctx.version, engineVersion: ENGINE_VERSION };
  const cls = ctx.classFor(equivalenceKey(ref));
  if (cls?.status === 'APPROVED' && cls.ruleVersion === ctx.version)
    return { tier: 'A', reasons: ['EXACT_MATCH_APPROVED'], ruleVersion: ctx.version, engineVersion: ENGINE_VERSION };
  return { tier: 'B', reasons: ['CLASS_NOT_APPROVED'], ruleVersion: ctx.version, engineVersion: ENGINE_VERSION };
}
```

Notes:
- `sameSet`, `decEq` (use `decimal.js` or BigInt-scaled integers), `ratioEq` are tiny pure functions with property-based tests.
- **Strength comparison uses decimals, never floating point**: `0.1+0.2` problems have no place in dosing data.
- The function is **symmetric for tiers A and C** and **explicitly directional is not required**; asymmetric rules (e.g., a reviewer allows X→Y but not Y→X) are possible only through `salt_interchange_rules`, which are directional.

### 8.5 Rule engine and equivalence graph

- **Rules** are data, not code: `ingredient_policies`, `salt_interchange_rules`, and `equivalence_classes.status`. Code is stable; clinical knowledge is versioned data owned by reviewers.
- **Graph shape.** Nodes = `medicines`. **Tier A edges are implicit**: all medicines in the same *approved* `equivalence_classes` are mutually Tier A (clique stored as one class row, not n² edges). **Tier B edges are explicit rows** in `alternative_mappings`, created by the recompute job when a pair differs only in reviewable ways. **Tier C is never stored.**
- **Recompute job** (`equivalence.recompute`): for each ingredient set touched by a change → load medicines → compute signatures → upsert `equivalence_classes` (new classes `PENDING`) → recompute Tier B edges → write `review_tasks` for new/changed items → invalidate caches.
- **Lookup path** (hot): `medicine.class_id → members (approved class)` + `alternative_mappings WHERE source_id = ? AND status='APPROVED'` → join prices/inventory. Two indexed queries.

### 8.6 Validation workflow and pharmacist approval

```mermaid
stateDiagram-v2
  [*] --> PENDING: new class / rule change
  PENDING --> NEEDS_INFO: reviewer requests data
  NEEDS_INFO --> PENDING: data fixed
  PENDING --> APPROVED: reviewer approves (reason + references)
  PENDING --> REJECTED: reviewer rejects
  APPROVED --> PENDING: composition/rule_version changes
  APPROVED --> REVOKED: reviewer/admin revokes (safety signal)
  REVOKED --> [*]
  REJECTED --> [*]
```

Reviewer console shows: the class members side by side (all 8 parameters, differences highlighted), source records, ingredient policy, and a free-text justification field (mandatory). Approval writes `equivalence_classes.status/approved_by/approved_at`, an `audit_logs` row, and bumps no global version unless a *rule* changed. Reviewer identity (name + registration number, stored in profile) is displayed on Tier A cards as "Validated by licensed pharmacist" **only when a real reviewer approved** — never in demo mode.

**Reviewer onboarding and QA [REC].** Two-person rule for NTI ingredients; monthly sampling of 5% of approved classes; revoke-and-notify path if any safety report is received.

### 8.7 Handling the "no reviewer yet" situation **[GAP G2]**

If no licensed reviewer has approved a class, the engine returns **Tier B with `CLASS_NOT_APPROVED`**, displayed as *"Same composition — pending pharmacist validation"*. The product therefore never claims Tier A without a human. For the hackathon demo, an optional `DEMO_MODE` seed can mark a small, clearly labelled set of classes as approved by a "Demo Reviewer"; the UI shows a persistent *Demo data* ribbon. **Never ship that seed to production.**

### 8.8 Edge cases (each needs a unit test)

| Case | Expected |
|---|---|
| Same moiety, different salt (e.g., tartrate vs succinate) | Tier C unless approved salt rule ⇒ Tier B |
| Strength expressed as salt vs base (e.g., 50 mg salt vs 50 mg base) | Tier C `STRENGTH_DIFFERS` |
| Combination with same drugs but different ratio | Tier C `STRENGTH_DIFFERS`/`RATIO_DIFFERS` |
| Combination vs single ingredient | Tier C `INGREDIENT_SET_DIFFERS` |
| IR vs SR/ER/XR | Tier B `RELEASE_PROFILE_DIFFERS` |
| Release profile `UNSPECIFIED` on either side | Tier C `MISSING_DATA` |
| Tablet vs capsule (different `form_class`) | Tier C |
| Oral vs injectable | Tier C `ROUTE_DIFFERS` |
| Unit mixing (mcg vs mg, g vs mg) | Correctly normalised; mismatch only if values differ |
| Per-5 mL liquid vs per-mL expression | Normalised through `per_basis`; unresolved ⇒ Tier C |
| NTI drug, all attributes equal | Tier B `NTI_REQUIRES_REVIEW` |
| Duplicate medicine records (same brand/maker listed twice) | Merged by data-quality tooling; engine treats as same class |
| Medicine deprecated/discontinued | Excluded from results; kept for history |
| Class approved under old `rule_version` | Treated as `PENDING` until re-approved |
| Candidate has no price/stock | Still shown as alternative (equivalence ≠ availability); UI shows "no price data" |
| Reference is itself a PMBJP generic | Same algorithm; PMBJP entries are ordinary medicines with `is_generic=true` |

### 8.9 Unit test plan (Vitest) — minimum set

```ts
describe('compare()', () => {
  it('exact 7-attribute match + approved class => A');
  it('exact 7-attribute match + unapproved class => B (CLASS_NOT_APPROVED)');
  it('salt mismatch, no rule => C (SALT_DIFFERS)');
  it('salt mismatch with approved rule => B (SALT_RULE_APPLIES)');
  it('strength 500mg vs 50mg => C');
  it('strength 0.5g vs 500mg => equal after normalisation');
  it('combination ratio mismatch => C');
  it('IR vs SR => B (RELEASE_PROFILE_DIFFERS)');
  it('UNSPECIFIED release => C (MISSING_DATA)');
  it('saltUnknown on candidate => C');
  it('route differs => C');
  it('NTI ingredient, all equal, approved class => B (NTI_REQUIRES_REVIEW)');
  it('never-interchange policy => B');
  it('class approved under older rule_version => not A');
  it('symmetry: compare(a,b).tier === compare(b,a).tier for non-directional rules');
  it('idempotent + deterministic: same inputs => same decision & hash');
});
// Property tests (fast-check): random mg/mcg/g conversions never flip equality; permuting ingredient order never changes the key.
// Golden file: 200 curated pairs reviewed by the pharmacist; CI fails on any tier change not accompanied by a rule_version bump.
```

**Acceptance:** 100% of golden pairs reproduce reviewer-assigned tiers; 0 false-Tier-A in an adversarial suite (≥ 100 near-miss pairs); `compare()` p99 < 1 ms; lookup endpoint p95 < 150 ms.

### 8.10 Audit history

`equivalence_decisions` stores `(reference, candidate, tier, reasons, rule_version, engine_version, input_hash)` for every decision shown in production (sampled at 10% once volume grows, 100% for Tier A/B shown to users in the first 90 days). `audit_logs` records every reviewer action with before/after JSON. Together they answer: *"Why was this shown as Tier A on 3 Feb, by which rules, approved by whom?"*
