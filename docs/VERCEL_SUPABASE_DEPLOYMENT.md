# Vercel + Supabase deployment

## Supabase database

The app is configured for the existing Supabase project `farm-management` (`xsdcqusnwilaelvpootz`) in Singapore. Its application schema, pgvector extension, feature migrations, and access hardening are applied there. The schema includes the farm, crop, inventory, livestock, onboarding, chat, market, and daily-log features.

The app uses a server-only `pg` connection. In Supabase, open **Connect** and copy the **Transaction Pooler** connection string for serverless traffic. Add it to Vercel as the sensitive `DATABASE_URL` variable. Do not use a `NEXT_PUBLIC_` prefix. Do not paste the connection URL into Git or build logs.

The application tables have RLS enabled. The Supabase Data API roles do not have table or sequence permissions because browser requests go through the Next.js server, which verifies the app's own session and ownership checks. The app does not need Supabase Auth, a publishable key, or a service-role key.

For a fresh Supabase project, set `DATABASE_URL` in a local `.env.local`, then run:

```bash
npm run db:setup
npm run db:migrate
```

`db:setup` creates the base schema and enables pgvector. `db:migrate` applies the persona, production feature, daily-log, RLS/privilege, and retrieval-function search-path migrations. The checked-in Supabase project already has these applied; do not rerun base setup against a database that contains real data.

## Create the Vercel project

Import `surajsurve4511/Smart-Farm-Management-System` from GitHub. For the initial setup, select the `deploy/supabase-vercel` branch. The project configuration is at the repository root.

Use these project settings:

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Root Directory | `./` (repository root) |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | Leave the Next.js default |
| Node.js Version | 22.x |
| Function region | Singapore (`sin1`) |

`vercel.json` pins Next.js and the Singapore function region to keep server functions close to this Supabase database. Vercel detects the build and output settings from `package.json` and Next.js; do not override the output directory.
The build script uses Next.js Webpack explicitly; the default Turbopack build stalled during local verification, while the optimized Webpack production build completed.

The deployment branch is not `main`. To serve it as production, either merge it into `main` after review or change the Vercel Production Branch to `deploy/supabase-vercel` in **Project Settings → Git**.

## Environment variables

Add these under **Project Settings → Environment Variables**. Mark secrets as sensitive and select the appropriate Vercel environments.

| Variable | Required | Value |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Supabase Transaction Pooler connection string |
| `AUTH_SECRET` | Yes | At least 32 random bytes; generate with `openssl rand -hex 32` |
| `GEMINI_API_KEY` | Yes for AI features | Server-side Gemini API key for chat, analysis, vision, and embeddings |
| `EMBEDDING_PROVIDER` | Yes | `gemini` |
| `MARKET_PRICE_API_KEY` | Optional | API key for market-price data |
| `WEATHER_API_KEY` | Optional | API key for weather data |
| `COOKIE_SECURE` | Optional | Leave unset; production cookies default to secure |

Set the required variables for Production and Preview. Use a separate Supabase project or database branch for Preview so preview deployments cannot change production records. `NODE_ENV` and `VERCEL` are supplied by Vercel; do not set them manually. Ollama variables are for local development and are not needed on Vercel.

The app sends image uploads through a Server Action. It caps the request at 4 MB and the selected images at 2.5 MB combined, below Vercel Functions' 4.5 MB payload limit.

## Verify a deployment

After the first deployment, open `/api/healthz`. It returns HTTP 200 when Postgres and pgvector are available. Then create an account and verify onboarding, farm creation, a daily log with a small image, and a Gemini chat request.
