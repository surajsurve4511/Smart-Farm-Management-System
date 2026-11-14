# 360° Comprehensive System Audit Matrix (Hardened Master)

**Project:** Smart Farm Management System (Smart Farm OS)  
**Author:** Hardening Worker (`worker_harden`)  
**Based on Baseline:** Architecture Worker (`worker_arch`), Challenger 1, and Reviewer 1 Reports  
**Date:** 2026-10-28  
**Scope:** Business Viability & Strategy, Code & Structural Architecture, Security & Multi-Tenancy, Adversarial Stress-Testing  
**Methodology:** Direct static analysis, runtime verification, empirical PostgreSQL stress-testing (`tests/stress/architectural-stress.mjs`), test suite execution, threat modeling, and regulatory cross-examination.  
**Status:** Approved Hardened Master Specification  

---

## Executive Summary & Threat Horizon

The Smart Farm Management System represents an ambitious vision to unite Agriculture 4.0 paradigms—IoT sensor telemetry, AI-driven agronomy, digital twin simulations, and autonomous robotics—under a modern Next.js 16 and PostgreSQL platform. 

However, a rigorous 360-degree audit across 25+ files, 4 test runners, foundational schemas, and **adversarial empirical stress-testing** reveals systemic vulnerabilities, operational bottlenecks, legal liabilities, and architectural flaws:
1. **Strategic Moat Deficit & Chemical Tank-Mix Void:** The "Biological Physics Engine" and "Hardware Swarm Hub" were initially illusory facades, while agronomic recommendations ignored multi-chemical tank mixing, exposing operators to crop loss and tort liability (`BIZ-01`, `BIZ-06`).
2. **Offline Void & Farmer Retention Collapse:** The platform is architected around synchronous online Server Actions, failing in rural acreage with intermittent connectivity (`BIZ-03`).
3. **Severe Regulatory & Advice Liability:** LLMs commanded to act as the "Autonomous Farm CEO" issue unverified chemical dosages without statutory disclaimers, chemical label validation, or tank-mix compatibility checks (`BIZ-05`, `BIZ-06`).
4. **Architectural & Concurrency Flaws:** Production connection pool leaks in `src/lib/db.ts` (`CODE-01`), unpartitioned telemetry heap tables with redundant B-tree indexing (`CODE-11`), and onboarding state machine foreign key deadlocks (`CODE-12`).
5. **Security Perimeter & Storage Isolation Breaches:** Unauthenticated public AI proxy exports (`SEC-01`), complete lack of database RLS on local tables (`SEC-02`), and empirical stress-test failures demonstrating cross-tenant veterinary and sensor HMAC data leakage alongside default-deny table bricking (`SEC-11`).

Below is the definitive, publication-grade 360° Audit Matrix cataloging all 29 identified findings across four core domains.

---

## 360° Audit Master Index

| ID | Domain | Title | Severity | Affected Target |
|---|---|---|---|---|
| **BIZ-01** | Business | Illusory Technical Moats ("Physics Engine" & "Swarm Hub" Facades) | **CRITICAL** | `src/lib/simulation/physics-engine.ts`, `goal.md` |
| **BIZ-02** | Business | Unit Economic Inversion in Consumer / Houseplant Tier (Gemini Vision vs CAC) | **HIGH** | `src/app/api/analyze-frame/route.ts`, `src/lib/gemini.ts` |
| **BIZ-03** | Business | Retention Collapse via Online-Only Architecture & Manual Entry Fatigue | **HIGH** | `src/app/dashboard/daily-log/`, `src/lib/db.ts` |
| **BIZ-04** | Business | Smallholder Hardware Capex Barrier & Field Sensor Failure Dynamics | **HIGH** | `PROJECT.md`, IoT skill scripts |
| **BIZ-05** | Business | Unmitigated Tort & Statutory Liability for Unchecked Agronomic Advice | **CRITICAL** | `src/lib/gemini.ts:183`, `ai-chat/actions.ts:137` |
| **BIZ-06** | Business | Multi-Chemical Tank-Mix Incompatibility & Antagonistic Phytotoxic Loss | **CRITICAL** | Advisory Engine, `cibrc_pesticide_registry` |
| **CODE-01** | Code | Production PostgreSQL Connection Pool Leak & Exhaustion Hazard | **HIGH** | `src/lib/db.ts:32-34` |
| **CODE-02** | Code | Synchronous External AI Blocking in Daily Log Ingestion Pipeline | **HIGH** | `src/app/dashboard/daily-log/actions.ts:63-106` |
| **CODE-03** | Code | Unbounded Sequential N+1 External LLM Invocations in Yield Prediction | **HIGH** | `src/app/dashboard/yield/actions.ts:34-94` |
| **CODE-04** | Code | Non-Transactional Multi-Statement Cascading Deletions | **MEDIUM** | `src/app/dashboard/farms/actions.ts:97-107` |
| **CODE-05** | Code | Tainted Connection Client Return on Transaction Rollback Error | **HIGH** | `src/lib/transaction.ts:13-16` |
| **CODE-06** | Code | Next.js 16 Deprecated Middleware File Convention | **MEDIUM** | `src/middleware.ts:1-25` |
| **CODE-07** | Code | Dual-Stack Codebase Schizophrenia & Dead Code Debt | **LOW** | Root `components/`, `services/`, `App.tsx` |
| **CODE-08** | Code | Complete Absence of Background Queue / Worker Infrastructure | **HIGH** | Project-wide architecture |
| **CODE-09** | Code | Unhandled Type Parsing on PostgreSQL NUMERIC Columns | **MEDIUM** | `src/app/dashboard/settings/actions.ts:40` |
| **CODE-10** | Code | Lack of Optimistic Concurrency Control Across Mutative Actions | **MEDIUM** | `farms/actions.ts`, `inventory/actions.ts` |
| **CODE-11** | Code | Unpartitioned Telemetry Time-Series Table & Redundant B-Tree Indexing | **HIGH** | `UNIFIED_SCHEMA.sql:547-561, 675` |
| **CODE-12** | Code | Onboarding Wizard State Machine Foreign Key Constraint Deadlock | **HIGH** | `ONBOARDING_ARCHITECTURE.md:207-222` |
| **SEC-01** | Security | Unauthenticated Public AI Proxy via `'use server'` Export | **CRITICAL** | `src/lib/gemini.ts:1-28` |
| **SEC-02** | Security | Complete Absence of Database-Level Row Level Security (RLS) | **HIGH** | `local_schema.sql`, `src/lib/db.ts` |
| **SEC-03** | Security | Hardcoded Live WeatherAPI Production Key in Git History | **HIGH** | `constants.ts:2`, `hooks/useWeather.ts:26` |
| **SEC-04** | Security | Stored & Indirect Prompt Injection in RAG Pipelines (Action Spoofing) | **HIGH** | `ai-chat/actions.ts:150`, `daily-log/actions.ts` |
| **SEC-05** | Security | Unauthenticated Swarm Fleet Dispatch Endpoint | **HIGH** | `src/app/api/swarm/orchestration/route.ts:19` |
| **SEC-06** | Security | Missing Brute-Force Protection & Lockout on Authentication Endpoints | **MEDIUM** | `src/app/(auth)/actions.ts:10-50` |
| **SEC-07** | Security | Unauthenticated Admin Scheme Seeding Endpoint | **MEDIUM** | `src/app/dashboard/schemes/actions.ts:58-95` |
| **SEC-08** | Security | Logout CSRF Vulnerability via HTTP GET Method | **LOW** | `src/app/auth/signout/route.ts:10-15` |
| **SEC-09** | Security | Stateless JWT Without Invalidation or Revocation Mechanism | **MEDIUM** | `src/lib/session.ts:24`, `src/lib/auth.ts:45` |
| **SEC-10** | Security | Critical Known CVEs in Runtime Dependencies (SSRF & DoS) | **HIGH** | `package.json:32-45` |
| **SEC-11** | Security | Default-Deny RLS Table Bricking & Missing Domain Table Isolation | **CRITICAL** | `UNIFIED_SCHEMA.sql:648-666` |

---

## Section 1: Business & Strategic Risks Matrix

### BIZ-01: Illusory Technical Moats ("Physics Engine" & "Swarm Hub" Facades)
- **ID:** BIZ-01 | **Severity:** CRITICAL
- **File Reference:** `goal.md:24-26`, `src/lib/simulation/physics-engine.ts:26-76`, `src/app/api/swarm/orchestration/route.ts:17-64`
- **Failure / Attack Scenario:** An enterprise client or venture due diligence team inspects the platform to evaluate claimed proprietary IP ("deterministic Biological Physics Engine predicting mRNA nano-fertilizer interactions"). They discover that `runDigitalTwinSimulation` simply prompts Google Gemini with string instructions and falls back to a crude decrement loop (`health -= 3`, `biomass += 1.5`), while the swarm dispatch is an unauthenticated mock generating pseudo-random strings. The enterprise terminates pilot contracts and initiates fraud proceedings for misrepresentation.
- **Impact Analysis:**
  - *Strategic:* Zero proprietary defensibility; competitors can duplicate the entire feature set with an off-the-shelf LLM API key in 48 hours.
  - *Commercial:* Complete collapse of institutional investor trust, enterprise contract cancellations, and reputational destruction.
- **Detailed Remediation Blueprint:**
  1. Deprecate generative LLM simulation claims. Replace them with standard, peer-reviewed agronomic differential equation models (FAO AquaCrop and Richards' equation).
  2. Implement genuine MQTT v5.0 and CoAP broker adapters with mutual TLS (mTLS) for actual micro-robot fleet integration.

### BIZ-02: Unit Economic Inversion in Consumer / Houseplant Tier (Gemini Vision vs CAC)
- **ID:** BIZ-02 | **Severity:** HIGH
- **File Reference:** `src/app/api/analyze-frame/route.ts:1-75`, `src/lib/gemini.ts:40-69`, `src/lib/rate-limit.ts`
- **Failure / Attack Scenario:** The platform launches a consumer "Personal Houseplant Care" app. Apartment plant owners upload 30 to 50 leaf photos per month for instant pest/health diagnosis. Each multimodal call to Gemini 2.5 Flash costs ~$0.0025, plus bandwidth and storage. Meanwhile, consumer acquisition cost (CAC) via digital social channels ranges between $15.00 and $35.00 per customer, with annual churn exceeding 55%. High inference costs combined with low consumer willingness-to-pay ($0 to $2.99/mo) generate deep negative gross margins.
- **Impact Analysis:**
  - *Financial:* Severe burn rate; every new free or low-tier consumer directly increases cloud infrastructure and LLM token bills without offsetting revenue.
- **Detailed Remediation Blueprint:**
  1. Implement client-side edge inference using TensorFlow.js / ONNX Runtime Web with an optimized MobileNet-V4 model (under 15 MB) for initial leaf health classification.
  2. Implement strict tiered quotas (3 free AI vision scans/month; paid subscription for unlimited).

### BIZ-03: Retention Collapse via Online-Only Architecture & Manual Entry Fatigue
- **ID:** BIZ-03 | **Severity:** HIGH
- **File Reference:** `src/app/dashboard/daily-log/page.tsx:1-120`, `src/app/dashboard/daily-log/actions.ts:43-111`, `src/lib/db.ts:17-37`
- **Failure / Attack Scenario:** A farmer in a rural agricultural belt attempts to open the digital field log while standing in a remote plot. The field has zero cellular reception or severe 2G packet loss. Because Next.js App Router relies on online Server Actions directly querying PostgreSQL, the page hangs indefinitely or crashes with an unhandled network error. When the farmer returns to Wi-Fi in the evening, they are confronted with a form demanding 10+ manual parameters. The farmer finds the overhead unmanageable and abandons the software within 7 days.
- **Impact Analysis:**
  - *Retention:* 90-day farmer churn rate exceeding 80%, starving the database of temporal operational history.
- **Detailed Remediation Blueprint:**
  1. Re-architect the client as an Offline-First Progressive Web App (PWA) using Service Workers, IndexedDB, and a local delta queue (RxDB/WatermelonDB).
  2. Implement zero-click automated telemetry using weather API backfills and satellite Synthetic Aperture Radar (SAR).

### BIZ-04: Smallholder Hardware Capex Barrier & Field Sensor Failure Dynamics
- **ID:** BIZ-04 | **Severity:** HIGH
- **File Reference:** `PROJECT.md:6-8`, `.agents/skills/iot-telemetry-auditor/scripts/audit-sensors.ts`
- **Failure / Attack Scenario:** Sales strategy pitches a $4,750 on-farm IoT deployment to smallholder farmers cultivating an average of 2.1 acres. In emerging markets, this single Capex expenditure represents 200% to 300% of their annual net farm income ($1,500–$2,200). Furthermore, heavy vertisol soils shrink and crack during dry spells, pulling away from sensor probe pins and triggering false 0% readings that cause over-irrigation.
- **Impact Analysis:**
  - *Market Penetration:* Sales stall in smallholder segments; platform restricted to rare mega-farms.
- **Detailed Remediation Blueprint:**
  1. Transition to Hardware-as-a-Service (HaaS) and Community Cooperative models (shared LoRaWAN gateways via FPOs).
  2. Deploy "Virtual Soil Sensing" integrating ESA Sentinel-1 C-band SAR backscatter data.

### BIZ-05: Unmitigated Tort & Statutory Liability for Unchecked Agronomic Advice
- **ID:** BIZ-05 | **Severity:** CRITICAL
- **File Reference:** `src/lib/gemini.ts:183-193`, `src/app/dashboard/ai-chat/actions.ts:137-148`, `src/app/dashboard/crop-guidance/actions.ts:54-66`
- **Failure / Attack Scenario:** The AI Agronomist prompts Gemini: *"Act decisively. You are not just an assistant; you are the CEO... mention product names, doses, timing."* An export grape grower queries the AI regarding powdery mildew 7 days before harvest. The LLM hallucinates an off-label recommendation: *"Spray Hexaconazole 5% EC at 3 ml/liter."* Hexaconazole is not registered for table grapes under CIB&RC label claims at that growth stage, and requires a mandatory 30-day Pre-Harvest Interval (PHI). The grapes are harvested, exported, and confiscated at an EU port for exceeding Maximum Residue Limits (MRL). The farmer files a $250,000 tort lawsuit for professional negligence.
- **Impact Analysis:**
  - *Legal / Criminal:* Potential prosecution under Section 29 of the Indian Insecticides Act 1968 and US FIFRA § 12(a)(2)(G) for unlawful off-label pesticide recommendations.
- **Detailed Remediation Blueprint:**
  1. Strip all commands directing LLMs to hallucinate chemical brand names or dosages.
  2. Implement an authoritative Deterministic Chemical Verification Engine cross-checking `cibrc_pesticide_registry`.
  3. Implement mandatory statutory disclaimer wrappers across all advice surfaces.
  4. Enforce strict Human-in-the-Loop (HITL) physical dual-confirmation gates.

### BIZ-06: Multi-Chemical Tank-Mix Incompatibility & Antagonistic Phytotoxic Loss
- **ID:** BIZ-06 | **Severity:** CRITICAL
- **File Reference:** Advisory Engine, `src/lib/gemini.ts:183`, `cibrc_pesticide_registry`
- **Failure / Attack Scenario:** Commercial broadacre and horticultural growers rarely apply single chemical formulations in isolation; they routinely tank-mix fungicides (e.g. Mancozeb), insecticides (e.g. Chlorpyrifos or Imidacloprid), and foliar micronutrients (e.g. Zinc sulfate) to avoid multiple tractor passes. The platform's original advisory logic modeled chemical treatments as mono-product events. When queried, the AI suggests combining incompatible chemicals (e.g., Copper Hydroxide with Organophosphates, or Sulfur with Horticultural Mineral Oils). The mixture undergoes alkaline hydrolysis, neutralizes active ingredients, forms insoluble gelatinous sludge that destroys sprayer nozzles, or triggers severe acute phytotoxicity, causing total leaf defoliation and $100,000+ crop loss across an entire vineyard.
- **Impact Analysis:**
  - *Crop Destruction:* Massive yield loss from chemical antagonism despite each individual chemical having label clearance.
  - *Tort Liability:* Total exposure to product liability lawsuits and insurance invalidation.
- **Detailed Remediation Blueprint:**
  1. Implement `chemical_tank_mix_compatibility` relation modeling physical, chemical, and biological antagonism pairs.
  2. Implement an algorithmic compatibility validation gate in `/api/v2/ai/diagnostics/consult`: block suggestions of incompatible chemical combinations.
  3. Include a mandatory "Jar Test" protocol and statutory disclaimer in all spray advisories.

---

## Section 2: Code & Structural Flaws Matrix

### CODE-01: Production PostgreSQL Connection Pool Leak & Exhaustion Hazard
- **ID:** CODE-01 | **Severity:** HIGH
- **File Reference:** `src/lib/db.ts:32-34`
- **Failure / Attack Scenario:** In `src/lib/db.ts`, lines 32–34 omit `global.__pgPool = pool` when `NODE_ENV === 'production'`. In containerized or serverless production environments, Next.js worker threads re-evaluate modules and instantiate new connection pools. With 5 worker threads, 100 connections are requested, exceeding PostgreSQL's `max_connections = 100` ceiling and causing total application downtime.
- **Detailed Remediation Blueprint:**
  Maintain the pool singleton globally regardless of `NODE_ENV`.

### CODE-02: Synchronous External AI Blocking in Daily Log Ingestion Pipeline
- **ID:** CODE-02 | **Severity:** HIGH
- **File Reference:** `src/app/dashboard/daily-log/actions.ts:63-106`, `src/lib/embeddings.ts:16`
- **Failure / Attack Scenario:** `submitDailyLog` sequentially calls Google Gemini over WAN, calls local Ollama with a 60-second timeout, and then inserts into the database. If Gemini or Ollama times out or errors, the uncaught exception terminates the Server Action and **the farmer's raw observation notes are permanently lost**.
- **Detailed Remediation Blueprint:**
  Save raw observations immediately to PostgreSQL with status `'pending'`, then enqueue asynchronous background processing via `pg-boss`.

### CODE-03: Unbounded Sequential N+1 External LLM Invocations in Yield Prediction
- **ID:** CODE-03 | **Severity:** HIGH
- **File Reference:** `src/app/dashboard/yield/actions.ts:34-94`
- **Failure / Attack Scenario:** `getYieldPredictions` iterates over every farm plot in a sequential `for...of` loop, executing an external HTTP round-trip to Gemini for each plot. For 12 plots, request execution exceeds 30 seconds, causing HTTP 504 Gateway Timeouts.
- **Detailed Remediation Blueprint:**
  Compute yield predictions on a nightly background cron job or batch all plots into a single structured prompt.

### CODE-04: Non-Transactional Multi-Statement Cascading Deletions
- **ID:** CODE-04 | **Severity:** MEDIUM
- **File Reference:** `src/app/dashboard/farms/actions.ts:97-107`
- **Failure / Attack Scenario:** `deleteFarm` deletes plots and then deletes the farm across two separate pooled queries without a wrapping transaction. If the connection drops or a constraint fails on the second query, plots are deleted while the farm remains in an orphaned state.
- **Detailed Remediation Blueprint:**
  Wrap multi-statement operations in `transaction()` or configure `ON DELETE CASCADE` in PostgreSQL foreign keys.

### CODE-05: Tainted Connection Client Return on Transaction Rollback Error
- **ID:** CODE-05 | **Severity:** HIGH
- **File Reference:** `src/lib/transaction.ts:13-16`
- **Failure / Attack Scenario:** If `client.query('ROLLBACK')` fails in `transaction<T>`, `finally { client.release() }` executes without an error argument, returning an un-rolled-back, broken transaction connection to the active pool, poisoning subsequent unrelated queries.
- **Detailed Remediation Blueprint:**
  Catch rollback errors and pass them into `client.release(rollbackError)` to destroy the broken socket.

### CODE-06: Next.js 16 Deprecated Middleware File Convention
- **ID:** CODE-06 | **Severity:** MEDIUM
- **File Reference:** `src/middleware.ts:1-25`
- **Failure / Attack Scenario:** Turbopack warns that `middleware` is deprecated in favor of `proxy`. Future Next.js versions will drop support, causing silent auth bypass.
- **Detailed Remediation Blueprint:**
  Migrate `src/middleware.ts` to `src/proxy.ts`.

### CODE-07: Dual-Stack Codebase Schizophrenia & Dead Code Debt
- **ID:** CODE-07 | **Severity:** LOW
- **File Reference:** Root `App.tsx`, `Dashboard.tsx`, `components/` (35 files), `services/dataService.ts`
- **Failure / Attack Scenario:** The repo contains an abandoned Vite prototype in the root alongside Next.js 16 in `src/`. Developers mistakenly edit dead mock files, leading to regressions.
- **Detailed Remediation Blueprint:**
  Archive root Vite prototype to `legacy/vite-prototype/` or purge it.

### CODE-08: Complete Absence of Background Queue / Worker Infrastructure
- **ID:** CODE-08 | **Severity:** HIGH
- **File Reference:** Project-wide architecture
- **Failure / Attack Scenario:** No background worker exists. If users do not visit pages, sensor alerts are never evaluated and Mandi prices are never updated.
- **Detailed Remediation Blueprint:**
  Deploy `pg-boss` or `BullMQ` to manage background jobs.

### CODE-09: Unhandled Type Parsing on PostgreSQL NUMERIC Columns
- **ID:** CODE-09 | **Severity:** MEDIUM
- **File Reference:** `src/app/dashboard/settings/actions.ts:40`, `tests/features-db/workflows.test.ts:106`
- **Failure / Attack Scenario:** `node-pg` returns `NUMERIC` columns as strings (`"4"` instead of `4`), causing assertion failures in test suites and NaN bugs in frontend components.
- **Detailed Remediation Blueprint:**
  Set `types.setTypeParser(1700, parseFloat)`.

### CODE-10: Lack of Optimistic Concurrency Control Across Mutative Actions
- **ID:** CODE-10 | **Severity:** MEDIUM
- **File Reference:** `src/app/dashboard/farms/actions.ts`, `inventory/actions.ts`, `livestock/actions.ts`
- **Failure / Attack Scenario:** Concurrent edits to inventory or livestock records overwrite each other silently without version checking (lost update anomaly).
- **Detailed Remediation Blueprint:**
  Add `version INTEGER DEFAULT 1` and require `WHERE version = $current_version`.

### CODE-11: Unpartitioned Telemetry Time-Series Table & Redundant B-Tree Indexing
- **ID:** CODE-11 | **Severity:** HIGH
- **File Reference:** `UNIFIED_SCHEMA.sql:547-561, 675`
- **Failure / Attack Scenario:** In `UNIFIED_SCHEMA.sql`, `sensor_telemetry_streams` declared `PRIMARY KEY (node_id, time)` and an explicit redundant index `CREATE INDEX idx_telemetry_time ON sensor_telemetry_streams(node_id, time DESC)`. PostgreSQL B-tree indexes natively support backward scans; the duplicate index doubles write amplification and buffer cache footprint on every sensor insert. Furthermore, the table was an unpartitioned regular heap table (`relkind = 'r'`), ensuring severe B-tree bloat and VACUUM stalls at commercial IoT streaming volumes (>10M rows/year).
- **Detailed Remediation Blueprint:**
  1. Remove redundant `idx_telemetry_time`.
  2. Implement native PostgreSQL time-series range partitioning (`PARTITION BY RANGE (time)`) with monthly partitions.

### CODE-12: Onboarding Wizard State Machine Foreign Key Constraint Deadlock
- **ID:** CODE-12 | **Severity:** HIGH
- **File Reference:** `ONBOARDING_ARCHITECTURE.md:207-222`, `UNIFIED_SCHEMA.sql:99-104`
- **Failure / Attack Scenario:** In `ONBOARDING_ARCHITECTURE.md`, Section 3 Step 4 guides Homestead, Nursery, and Livestock users to create their first operational entity (`homestead_beds`, `nursery_facilities`, etc.). However, all domain tables enforce `farm_id UUID NOT NULL REFERENCES public.farms(id)`. Because the onboarding journey never provisions a parent `farms` record for these personas, executing Step 4 immediately triggers `error: null value in column "farm_id" violates not-null constraint`, deadlocking the registration wizard.
- **Detailed Remediation Blueprint:**
  1. In `completeOnboardingAction`, auto-provision a default parent `farms` record before inserting seed entities.
  2. Synchronize `onboarding_completed` and `onboarding_step` columns in `tenant_persona_settings`.

---

## Section 3: Security Vulnerabilities Matrix

### SEC-01: Unauthenticated Public AI Proxy via `'use server'` Export
- **ID:** SEC-01 | **Severity:** CRITICAL
- **File Reference:** `src/lib/gemini.ts:1-28`
- **Failure / Attack Scenario:** `'use server'` at file scope exposes `generateContent`, `analyzeImageWithAI`, and other functions as unauthenticated public RPC endpoints, allowing external attackers to use the server as a free LLM proxy.
- **Detailed Remediation Blueprint:**
  Remove `'use server'` from `src/lib/gemini.ts` and add `import 'server-only'`.

### SEC-02: Complete Absence of Database-Level Row Level Security (RLS)
- **ID:** SEC-02 | **Severity:** HIGH
- **File Reference:** `local_schema.sql:1-170`, `src/lib/db.ts:17-26`
- **Failure / Attack Scenario:** `local_schema.sql` omits RLS entirely. Connecting as superuser means any query lacking `WHERE farmer_id = $1` returns other tenants' data.
- **Detailed Remediation Blueprint:**
  Enable RLS on all multi-tenant tables and enforce policies via `current_setting('app.current_user_id', true)::uuid`.

### SEC-03: Hardcoded Live WeatherAPI Production Key in Git History
- **ID:** SEC-03 | **Severity:** HIGH
- **File Reference:** `constants.ts:2`, `hooks/useWeather.ts:26`
- **Failure / Attack Scenario:** Live WeatherAPI production key is committed in plaintext.
- **Detailed Remediation Blueprint:**
  Rotate key, purge git history, and store in `.env.local`.

### SEC-04: Stored & Indirect Prompt Injection in RAG Pipelines (Action Spoofing)
- **ID:** SEC-04 | **Severity:** HIGH
- **File Reference:** `src/app/dashboard/ai-chat/actions.ts:104, 150`, `src/lib/gemini.ts:73-86`
- **Failure / Attack Scenario:** Untrusted user notes stored in `daily_logs` are embedded and concatenated directly into the LLM system instruction, allowing prompt injection to hijack autonomous robot dispatch commands.
- **Detailed Remediation Blueprint:**
  Wrap untrusted context in strict XML delimiters, sanitize inputs, and mandate HITL dual-confirmation modals.

### SEC-05: Unauthenticated Swarm Fleet Dispatch Endpoint
- **ID:** SEC-05 | **Severity:** HIGH
- **File Reference:** `src/app/api/swarm/orchestration/route.ts:19-70`
- **Failure / Attack Scenario:** `/api/swarm/orchestration` accepts POST dispatch requests without checking user authentication or plot ownership.
- **Detailed Remediation Blueprint:**
  Enforce `getCurrentUser()` and verify that `fieldId` belongs to the requesting user.

### SEC-06: Missing Brute-Force Protection & Lockout on Authentication Endpoints
- **ID:** SEC-06 | **Severity:** MEDIUM
- **File Reference:** `src/app/(auth)/actions.ts:10-50`
- **Failure / Attack Scenario:** No rate limiting or lockout exists on login/signup, exposing accounts to automated credential stuffing.
- **Detailed Remediation Blueprint:**
  Implement IP and account sliding-window rate limiting with exponential backoff.

### SEC-07: Unauthenticated Admin Scheme Seeding Endpoint
- **ID:** SEC-07 | **Severity:** MEDIUM
- **File Reference:** `src/app/dashboard/schemes/actions.ts:58-95`
- **Failure / Attack Scenario:** `seedSchemes()` is an unauthenticated Server Action that triggers batch inserts and Ollama embeddings.
- **Detailed Remediation Blueprint:**
  Restrict to admin role or move to an offline migration script.

### SEC-08: Logout CSRF Vulnerability via HTTP GET Method
- **ID:** SEC-08 | **Severity:** LOW
- **File Reference:** `src/app/auth/signout/route.ts:10-15`
- **Failure / Attack Scenario:** `/auth/signout` clears cookies on GET, allowing external `<img src="/auth/signout">` tags to log out users involuntarily.
- **Detailed Remediation Blueprint:**
  Require HTTP POST with CSRF verification.

### SEC-09: Stateless JWT Without Invalidation or Revocation Mechanism
- **ID:** SEC-09 | **Severity:** MEDIUM
- **File Reference:** `src/lib/session.ts:24`, `src/lib/auth.ts:45`
- **Failure / Attack Scenario:** JWTs cannot be revoked upon logout or compromise because no server-side token version or blocklist exists.
- **Detailed Remediation Blueprint:**
  Add `token_version` to `users` and verify on each request.

### SEC-10: Critical Known CVEs in Runtime Dependencies (SSRF & DoS)
- **ID:** SEC-10 | **Severity:** HIGH
- **File Reference:** `package.json:32-45`
- **Failure / Attack Scenario:** Unpatched dependencies in Next.js, protobufjs, and sharp exhibit known SSRF and DoS vulnerabilities.
- **Detailed Remediation Blueprint:**
  Upgrade Next.js and dependencies to patched versions.

### SEC-11: Default-Deny RLS Table Bricking & Missing Domain Table Isolation
- **ID:** SEC-11 | **Severity:** CRITICAL
- **File Reference:** `UNIFIED_SCHEMA.sql:648-666`, `tests/stress/architectural-stress.mjs:534-617`
- **Failure / Attack Scenario:**
  1. *Cross-Tenant Leakage:* In the baseline schema, RLS was omitted entirely on `veterinary_health_and_withdrawal_records`, `sensor_nodes`, `circular_resource_transfers`, `homestead_beds`, `nursery_facilities`, and `aquaculture_ponds`. As proven empirically in `tests/stress/architectural-stress.mjs:534-565`, tenant Alice successfully queried tenant Bob's private veterinary drug administration and exfiltrated Bob's LoRaWAN `hmac_secret_hash` to forge sensor telemetry.
  2. *Default-Deny Table Bricking:* `poultry_flocks` and `propagation_batches` had RLS enabled, but zero policies were created. Under PostgreSQL engine rules, enabling RLS without policies applies a default-deny policy for non-superusers. Legitimate farm owners querying their own poultry flocks or nursery batches returned **0 rows**, causing total denial-of-service.
- **Impact Analysis:**
  - *Multi-Tenant Privacy Breach:* Leaks veterinary trade secrets and cryptographic sensor credentials across tenants.
  - *Denial-of-Service:* Bricks poultry and nursery modules for legitimate paying customers.
- **Detailed Remediation Blueprint:**
  1. Enable RLS on ALL tenant and domain tables.
  2. Define explicit policies for `poultry_flocks` and `propagation_batches` using `farm_id IN (SELECT id FROM farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)`.
  3. Define explicit policies for all child tables (`veterinary_records`, `sensor_nodes`, `circular_transfers`, etc.).

---

## Section 4: Architectural Adversarial Stress-Test Findings & Empirical Evaluations

The table below catalogs the **11 empirical failure modes** confirmed by Challenger 1 (`tests/stress/architectural-stress.mjs`) and their hardened remediations:

| Stress Test ID | Category | Empirical Observation | Root Cause | Hardened Remediation |
|---|---|---|---|---|
| `RLS-LEAK-VET-RECORDS` | `RLS_SECURITY` | Alice queried Bob's veterinary diagnosis and drug details (`Enrofloxacin 10%`, safe date: `2026-11-08`). | `veterinary_health_and_withdrawal_records` lacked `ENABLE ROW LEVEL SECURITY`. | Added RLS and explicit policy scoped by `farm_id IN (SELECT id FROM farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)`. |
| `RLS-LEAK-SENSOR-HMAC` | `RLS_SECURITY` | Alice queried Bob's `sensor_nodes` and extracted `A84041000181A92C` and `super_secret_hmac_key_bob_farm`. | `sensor_nodes` lacked `ENABLE ROW LEVEL SECURITY`. | Added RLS and isolation policy on `sensor_nodes`. |
| `RLS-LEAK-CIRCULAR-TRANSFERS` | `RLS_SECURITY` | Alice queried Bob's private manure and bio-nutrient transfers. | `circular_resource_transfers` lacked `ENABLE ROW LEVEL SECURITY`. | Added RLS and isolation policy on `circular_resource_transfers`. |
| `RLS-DENIAL-OF-SERVICE-POULTRY` | `RLS_SECURITY` | Bob queried his own flock `BOB-FLOCK-01` and received 0 rows. | `poultry_flocks` had RLS enabled but ZERO policies created (default-deny). | Added `CREATE POLICY poultry_tenant_isolation ON public.poultry_flocks`. |
| `RLS-DENIAL-OF-SERVICE-PROPAGATION` | `RLS_SECURITY` | Bob queried his own nursery batch and received 0 rows. | `propagation_batches` had RLS enabled but ZERO policies created. | Added `CREATE POLICY propagation_batches_isolation ON public.propagation_batches`. |
| `INDEX-REDUNDANCY-TELEMETRY` | `CONCURRENCY` | `sensor_telemetry_streams` declared `PRIMARY KEY (node_id, time)` AND `idx_telemetry_time(node_id, time DESC)`. | Redundant B-tree index doubled write amplification and cache footprint. | Dropped duplicate index `idx_telemetry_time`. Primary key natively handles backward scans. |
| `TELEMETRY-UNPARTITIONED-HEAP` | `CONCURRENCY` | `pg_class.relkind` showed `sensor_telemetry_streams` was regular heap table (`relkind = 'r'`). | Unpartitioned table guaranteed B-tree bloat and VACUUM stalls at scale. | Converted table to `PARTITION BY RANGE (time)` with monthly partitions. |
| `PGVECTOR-MISSING-ANN-INDEX` | `PGVECTOR` | `EXPLAIN ANALYZE` on `match_rag_agronomy` performed $O(N)$ sequential scan across all 768d vectors. | No ANN index was defined on `rag_agronomy_knowledge.embedding`. | Added HNSW index: `CREATE INDEX idx_rag_knowledge_vector USING hnsw (embedding vector_cosine_ops)`. |
| `STATE-MACHINE-FK-DEADLOCK-HOMESTEAD` | `STATE_MACHINE` | Onboarding Step 4 failed with `null value in column "farm_id" violates not-null constraint`. | State machine inserted `homestead_beds` without provisioning a parent farm. | `completeOnboardingAction` automatically provisions parent farm in the same transaction. |
| `STATE-MACHINE-FK-DEADLOCK-NURSERY` | `STATE_MACHINE` | Onboarding Step 4 failed inserting `nursery_facilities` with null `farm_id`. | State machine failed to provision parent farm for commercial nursery persona. | `completeOnboardingAction` auto-provisions parent farm for nursery. |
| `SCHEMA-DISCREPANCY-ONBOARDING-COLUMNS` | `SCHEMA` | `tenant_persona_settings` lacked `onboarding_completed` and `onboarding_step` columns. | Schema omission caused column mismatch runtime exceptions during onboarding. | Added both columns with defaults to `tenant_persona_settings` in DDL. |

---

## Remediation Roadmap & Execution Sequencing

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       REMEDIATION EXECUTION PHASES                          │
├─────────────────┬───────────────────────────────────────────────────────────┤
│ PHASE 1:        │ 1. SEC-01: Remove 'use server' from src/lib/gemini.ts     │
│ CRITICAL HOTFIX │ 2. SEC-03: Revoke and purge hardcoded WeatherAPI key      │
│ (Immediate)     │ 3. BIZ-05 / BIZ-06: Implement chemical tank-mix validation│
│                 │    statutory disclaimer and HITL dual-approval gates      │
│                 │ 4. CODE-01: Fix production connection pool leak in db.ts  │
├─────────────────┼───────────────────────────────────────────────────────────┤
│ PHASE 2:        │ 1. SEC-02 / SEC-11: Enable complete RLS & policies across │
│ DATA & SECURITY │    ALL domain & child tables                              │
│ STRENGTHENING   │ 2. CODE-11: Range-partition sensor telemetry by time and   │
│ (Hardened M2/M3)│    drop redundant B-tree index                            │
│                 │ 3. PGVECTOR: Build HNSW index on rag_agronomy_knowledge   │
│                 │ 4. CODE-12: Auto-provision parent farms in onboarding     │
│                 │ 5. POSTGIS: Add native MultiPolygon geometry & GIST index │
├─────────────────┼───────────────────────────────────────────────────────────┤
│ PHASE 3:        │ 1. CODE-02 / CODE-08: Introduce pg-boss worker queue      │
│ OPERATIONAL &   │    to decouple synchronous AI logging                     │
│ PERFORMANCE     │ 2. CODE-03: Parallelize or pre-calculate yield predictions│
│ (Milestone 4)   │ 3. CODE-04: Wrap farm/plot deletions in transactions      │
│                 │ 4. CODE-10: Implement optimistic concurrency control      │
├─────────────────┼───────────────────────────────────────────────────────────┤
│ PHASE 4:        │ 1. BIZ-03: Re-architect frontend as Offline-First PWA     │
│ STRATEGIC MOAT  │ 2. BIZ-01: Integrate deterministic ag models (AquaCrop)   │
│ EVOLUTION       │ 3. BIZ-04: Deploy Virtual Satellite SAR sensing           │
│ (Milestone 4/5) │ 4. BIZ-02: Deploy on-device ONNX plant vision models      │
└─────────────────┴───────────────────────────────────────────────────────────┘
```

---
*End of AUDIT_MATRIX.md — Hardened Master Audit Specification.*
