# Local Ollama embeddings

The application uses `nomic-embed-text:v1.5` for embeddings: 137M parameters, 274 MB download, 768 dimensions. It uses `search_document:` and `search_query:` prefixes. Chat, journal analysis, crop specialist responses and image diagnosis still use Gemini; this change does not make those features offline.

The development laptop has an Intel i7-8665U (4 cores / 8 threads), approximately 15 GiB usable RAM, Intel UHD 620 integrated graphics and 183 GB free disk. This model is substantially lighter than the installed 4.7 GB `qwen3-embedding:8b`. The client uses four CPU threads and unloads the model after five idle minutes. English retrieval is the supported baseline; Hindi/Marathi relevance has not been evaluated.

## Setup (Node 24, local PostgreSQL + pgvector)

```bash
ollama pull nomic-embed-text:v1.5
# If Ollama is not already running: ollama serve
npm run embeddings:setup
npm run embeddings:reindex
npm run dev
```

`OLLAMA_BASE_URL` defaults to `http://127.0.0.1:11434`. Embedding requests are restricted to HTTP loopback addresses; no cloud fallback or API key is used. In a deployment, Ollama must run alongside the app with a reachable loopback endpoint. A hosted app cannot reach the developer laptop's localhost.

The additive migration creates `local_embedding` and `local_embedding_model` columns. Original `embedding` values are preserved. Retrieval filters by farmer and model/prefix version. Reindexing processes small batches sequentially and skips already indexed records. Concurrently changed rows are not overwritten; rerun to pick them up. Changing the embedding model or prefix convention requires a new model identifier and reindexing. Fresh `db:setup` also applies this migration.

Settings → API Status performs a real embedding request and displays connection status and latency. Requests time out after 60 seconds. Oversized inputs fail explicitly instead of silently truncating farm information; journal persistence still depends on successful AI analysis and embedding, a separate production-readiness issue.

## Verification

```bash
npm run test:security
npm run test:security-db
npm run test:embeddings
RUN_OLLAMA_UI=1 npm run test:ui
```

The embedding integration test calls real Ollama, creates a disposable PostgreSQL database, verifies vector retrieval, farmer/model isolation and exclusion of legacy vectors, then removes only its test database. Database creation permission is required. Browser tests need Playwright Chromium (or `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`). The Browser plugin was unavailable during this implementation; Playwright was used.

References: [Ollama model](https://ollama.com/library/nomic-embed-text), [embedding API](https://docs.ollama.com/api/embed), [model task-prefix guidance](https://huggingface.co/nomic-ai/nomic-embed-text-v1.5).

## Measured locally (2026-10-27)

Ollama 0.30.11 reported 376 MB loaded memory and 100% CPU execution. A document/query pair completed in 679 ms in one smoke run (not a sustained benchmark); the related rice-query cosine similarity was 0.828. Reindexing populated three existing schemes; there were no daily logs to migrate. The integration test used synthetic daily logs in its disposable database.
