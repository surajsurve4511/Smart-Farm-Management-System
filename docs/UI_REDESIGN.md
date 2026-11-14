# Farm OS visual redesign

The redesign follows the requested bold, colorful direction: violet identity, mint/lilac/peach/yellow cards, locally hosted Manrope typography, and an original vector farm illustration.

## What changed

- Rebuilt the landing page, login, registration, sidebar, workspace header, and dashboard.
- Added searchable navigation, keyboard-accessible mobile navigation, light/dark themes, reduced-motion support, and visible focus states.
- Kept existing farm operations connected to the local PostgreSQL backend. The overview now includes plot summaries returned by the existing authenticated dashboard action.
- Added explicit loading, empty, retry, missing-location, and weather-failure states. Failed weather requests no longer display fabricated weather.
- Applied shared styles to existing module cards, forms, and modal backdrops. Simplified the farm, journal, and assistant copy.
- Preserved the existing authentication and database contracts. The subsequent targeted security fixes are documented in `SECURITY_HARDENING.md`.

## Preview

```sh
npm install
npm run dev -- --webpack --port 3100
```

Open http://localhost:3100. Sign in with an existing local account, or use the demo credential filler if this installation has already been seeded. Database setup is unchanged; environment names are documented in `.env.local.example`.

## Verification

The user journey is landing page → sign-in → authenticated dashboard action → local database records → responsive dashboard, with navigation to existing farm tools.

| Boundary | Result |
| --- | --- |
| Public pages and responsive layouts | Passed desktop and 390px mobile checks |
| Sign-in and protected pages | Passed using the existing local demo account |
| Dashboard database response | Actual plot records and summary metrics rendered |
| Search and existing module navigation | Passed |
| Theme persistence | Passed after reload |
| Mobile drawer keyboard focus and Escape | Passed |
| Weather failure and dashboard retry | Passed using simulated failed requests |
| TypeScript and production build | Passed with `npm run build -- --webpack` |
| ESLint | Passed for rewritten components, navigation, and browser tests |

Seven browser tests live in `tests/ui/redesign.spec.ts`. They use the existing local demo account and do not create or delete farm records. They need the configured local database and seeded account. Registration validation is tested without creating an account.

```sh
npx playwright install chromium
npm run test:ui
```

An existing browser binary can be supplied with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. The tests start a development server on port 3100 or reuse one already running there.

Screenshots from the local review are in the ignored `artifacts/ui-redesign/` directory. Live weather was observed during the manual browser check; the automated failure-state test does not depend on a live weather service. No AI responses, registration writes, or farm mutations were exercised. Whole-repository lint still includes pre-existing failures outside the rewritten components. The production build reports the existing middleware deprecation and JOSE Edge Runtime warnings.

## Assets

`public/farm-landscape.svg` is an original code-native illustration. Manrope font files are hosted locally; their SIL Open Font License is included in `public/fonts/Manrope-LICENSE.txt`.
