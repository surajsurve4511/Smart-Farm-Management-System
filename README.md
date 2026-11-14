# Smart Farm Management System

Smart Farm OS is a Next.js 16 application with a Supabase PostgreSQL database and pgvector search. Vercel hosts the Next.js app; the server connects to Supabase through a private database connection string.

## Run locally

1. Use Node.js 22 and install dependencies with `npm ci`.
2. Copy `.env.local.example` to `.env.local` and set `AUTH_SECRET` and `GEMINI_API_KEY`.
3. Start local PostgreSQL with pgvector, then run `npm run db:setup` and `npm run db:migrate`.
4. Set `EMBEDDING_PROVIDER=ollama` and start Ollama for local embeddings, or use `EMBEDDING_PROVIDER=gemini` with a Gemini API key.
5. Start the app with `npm run dev`.

## Deploy

See [Vercel and Supabase deployment](docs/VERCEL_SUPABASE_DEPLOYMENT.md) for the Vercel project settings, Supabase connection setup, migrations, and environment variables.

The app uses its own server-side sign-in and session cookies. It does not require Supabase Auth or a Supabase service-role key. Never expose `DATABASE_URL`, `AUTH_SECRET`, or `GEMINI_API_KEY` with a `NEXT_PUBLIC_` prefix.

## License

This project is proprietary and available only for evaluation of this submission. See [LICENSE](LICENSE). Commercial, production, and other reuse require prior written permission.
