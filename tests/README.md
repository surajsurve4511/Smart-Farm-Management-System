# Repeatable feature and flow tests

Maintained by Codex, updated 2026-11-05. Run these after changes; add a failing behavior test before fixing a defect.

## Commands

```bash
npm test                       # Unit/security/provider/domain tests and feature-map guard
npm run test:security-db        # Auth/transaction checks against disposable PostgreSQL
npm run test:features           # Full-schema workflows; real SQL, mocked auth/AI
npm run test:acceptance         # Required readiness behaviors; genuine failures block completion
npm run test:embeddings         # Real local Ollama + pgvector retrieval/isolation
npm run test:all                # All above plus Chrome regressions and production build
npm run test:all -- --headed    # Full run with visible Chrome
npm run test:ui:headed          # Browser suite; local Ollama status is opt-in
npm run test:ui:journey:headed  # One visible Chrome session and one demo login across the main farm workflows
RUN_OLLAMA_UI=1 npm run test:ui:headed
npm run test:ui:debug           # Step through browser interactions
```

`test:all` stops on failure and explicitly enables Ollama UI validation. `test:regression` omits only acceptance contracts and must not be used as a release-readiness claim. Acceptance tests are normal assertions, never skipped or marked as expected failures.

## Isolation and requirements

- Node 24, installed dependencies, local PostgreSQL with pgvector, and database credentials in `.env.local`.
- The database account needs CREATE DATABASE permission. Database suites and browser runs create randomly named disposable databases, clear `DATABASE_URL` in the app subprocess so `PGDATABASE` selects that database, and remove the disposable database on normal exit or test failure. Application data is never truncated or seeded by these runners.
- Browser fixtures apply the base schema plus every sorted SQL migration. They create their own demo account, profile, farm and plot. They use `http://localhost:3101`, a fresh auth secret, a separate `.next-test` build directory, and refuse to reuse an unrelated server.
- The continuous journey is one Playwright test and one browser page, so it signs in once and carries the same session across navigation and reloads. The wider regression suite keeps separate contexts for anonymous access, signup and sign-out checks; those flows require clean sessions by design.
- Cloud generation and market/weather server API keys are blanked in the browser process to prevent paid provider calls. AI success contracts use mocks; real local embeddings are tested separately. Public browser weather requests may still access Open-Meteo.
- Chrome at `/usr/bin/google-chrome` is selected automatically. Override with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, or install Playwright Chromium. Headed/debug requires a graphical session; your personal Chrome profile is not used.
- Ollama must be running with `nomic-embed-text:v1.5` for the full suite. Missing Ollama fails the full suite rather than silently skipping it.
- Browser screenshots/traces go to the OS temporary directory (`farm-ui-test-results`), not source control. `npx playwright show-trace <trace.zip>` opens a failed interaction trace.
- An uncatchable kill/power loss can leave a temporary database; remove only confirmed `farm_*_test_<hex>` databases after checking no test runner is using them.

## Test organization

| Directory/file | Behavior verified |
|---|---|
| `security/` | Sessions/auth, ownership, signup validation/rollback, prompt boundaries, transaction failures, health endpoint, image validation/rate limits, embedding client |
| `security-db/` | Real SQL auth ownership and onboarding transactions |
| `features-db/workflows.test.ts` | Farm/plot/inventory/livestock CRUD and tenant isolation, profile/settings, dashboard totals, journals, chat history/RAG, crop/yield provider success/failure, scheme eligibility, six personas, plants/watering, garden beds, nursery stages, veterinary records, tank-mix audit persistence |
| `contracts/readiness.test.ts` | Journal survival during AI/embedding outages; negative stock rejection; explicit expiry clearing; veterinary ownership; empty scheme filters do not insert rows |
| `unit/` | Market success/error mapping, digital-twin response/fallback, daily-log embedding input size, VPD arithmetic, configured companion/mix rules, withdrawal-time boundary, simulated fleet responses, feature-map guard |
| `integration/embeddings.mjs` | Real embedding vectors and pgvector search at the app threshold; farmer/model/legacy isolation |
| `ui/business-logic.spec.ts` | Plant watering, configured companion warnings, nursery stage advancement, veterinary quarantine display, tank-mix warning display |
| `ui/feature-flows.spec.ts` | Farm/plot and inventory persistence/deletion, profile persistence, signup/onboarding/login/logout, saved journal during cloud outage, remaining feature-screen rendering |
| `ui/continuous-journey.spec.ts` | One authenticated page session across search/theme/reload, farm/plot and inventory writes, profile persistence, core feature routes, and optional live image-to-RAG submission |
| `ui/redesign.spec.ts` | Public layouts, form errors, protected redirects, themes/search, mobile focus/drawer, weather/retry UI, API rejection |
| `ui/local-embeddings.spec.ts` | Real Ollama status refresh, page identity, console errors and mobile overflow |
| `feature-map.json` | Every current page/route/action entry point, related test files, and remaining work |
| `runners/`, `helpers/` | Orchestration and disposable fixture setup |

`stress/` contains older standalone diagnostic scripts. They are not part of the verified release gate; inspect their database targets and side effects before running them.

## What the tests discovered and now protect

The first acceptance run failed five real requirements. Fixes now persist observations before AI, preserve analysis when embeddings fail, validate nonnegative stock, allow explicit expiry clearing, transactionally enforce veterinary animal ownership, and stop filtered scheme reads from seeding data. The same assertions must remain green after future edits.

## Remaining work and honest limits

A mapped feature is not a claim of exhaustive coverage. [`feature-map.json`](feature-map.json) lists feature-specific gaps. No code-coverage percentage has been measured.

- Journal photo storage, idempotency/retries, interrupted-submission recovery and analysis retry UI remain unfinished.
- Some CRUD edit actions exist without browser edit controls. Field boundary/concurrency tests are not exhaustive.
- Successful cloud AI, real camera/audio lifecycle, multilingual relevance, live market/weather correctness, and scheme source freshness require separate integration/acceptance work.
- Simulated digital-twin/swarm/nano features are prototypes. Simulated response tests do not establish actual physics, hardware connectivity, secure dispatch, or completed field work.
- VPD, compatibility and withdrawal tests check software behavior against configured rules. They do not certify scientific, chemical, veterinary, regulatory, or food-safety correctness. Human domain review is required.
- Notifications, account recovery, email verification, comprehensive accessibility, other browser engines, load, backup/restore and deployment checks remain outside this suite.

## Workflow for every enhancement

1. Locate the entry in `feature-map.json`; add the user flow and tests before implementation. The map guard fails when an entry-point file is added without registration.
2. Add a test that reproduces the defect or states the required user-visible result, including persistence and authorization where relevant. An action succeeding without a saved-result assertion is insufficient.
3. Use disposable fixtures for writes. Never turn a failing acceptance requirement into a skip or expected failure just to obtain a green run.
4. Implement the change, rerun its suite, then run `npm run test:all` before calling it complete.
5. Update the remaining-work entries and report any untested real-service or manual acceptance requirements explicitly.
