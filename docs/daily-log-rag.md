# Daily journal image and RAG pipeline

The field journal saves the observation and image bytes to PostgreSQL before calling an AI service. Each later step adds a row to `daily_log_pipeline_events`; the browser polls the authenticated pipeline endpoint so the step list updates while processing continues.

## Configure local models

Set `GEMINI_API_KEY` in the project root `.env.local` for Gemini image descriptions and farm-log analysis. Configure Ollama in the same file if the default local model names differ:

```dotenv
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_EMBEDDING_MODEL=nomic-embed-text:v1.5
OLLAMA_TEXT_FALLBACK_MODEL=llama3.2:1b
OLLAMA_VISION_MODEL=qwen3.5:0.8b
```

Install the selected local models once:

```sh
ollama pull nomic-embed-text:v1.5
ollama pull llama3.2:1b
ollama pull qwen3.5:0.8b
ollama pull qwen3-embedding:8b
```

Nomic generates the standard 768 dimensional journal vector. Qwen's embedding model is tried if Nomic is unavailable; both are checked for compatible dimensions. Llama 3.2 1B is the first local text fallback, followed by Qwen 3.5 0.8B. Qwen 3.5 0.8B also handles image description if Gemini Vision is unavailable.

Apply the schema change with:

```sh
npm run db:migrate
```

The provided `test_images/melograno-malattia.jpg` is available as **Use provided pomegranate leaf demo** in the journal photo step. The journal accepts up to five JPG, PNG, or WebP files, up to 2 MB each and 8 MB total. History shows the saved image, generated description, analysis, and embedding model; the processing panel shows pipeline events as they are written.
