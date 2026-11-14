/** Local pgvector embedding providers used by journal indexing and retrieval. */
export const EMBEDDING_MODEL = process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text:v1.5'
export const EMBEDDING_MODEL_ID = `ollama:${EMBEDDING_MODEL}:search-prefix-v1`
export const EMBEDDING_DIMENSIONS = 768
const FALLBACK_MODELS = ['qwen3-embedding:8b']

export async function embedTextWithFallback(text: string, purpose: 'document' | 'query' = 'document') {
  if (!text.trim()) throw new Error('Embedding input must not be empty')
  const failures: string[] = []
  for (const model of [EMBEDDING_MODEL, ...FALLBACK_MODELS]) {
    try {
      const vector = await requestEmbedding(text, purpose, model)
      return { vector, modelId: `ollama:${model}:search-prefix-v1`, model, failures }
    } catch (error) {
      failures.push(`${model}: ${error instanceof Error ? error.message : 'unavailable'}`)
    }
  }
  throw new Error(`No local embedding model is ready (${failures.join('; ')})`)
}

export async function embedText(text: string, purpose: 'document' | 'query' = 'document') {
  return (await embedTextWithFallback(text, purpose)).vector
}

async function requestEmbedding(text: string, purpose: 'document' | 'query', model: string) {
  const base = getLocalOllamaUrl()
  const response = await fetch(new URL('/api/embed', base), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, input: `search_${purpose}: ${text}`, dimensions: EMBEDDING_DIMENSIONS, truncate: false, keep_alive: '5m', options: { num_thread: 4 } }),
    signal: AbortSignal.timeout(90_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const value: unknown = (await response.json()).embeddings?.[0]
  if (!Array.isArray(value) || value.length !== EMBEDDING_DIMENSIONS || !value.every(v => typeof v === 'number' && Number.isFinite(v)) || value.every(v => v === 0)) {
    throw new Error(`model did not return a valid ${EMBEDDING_DIMENSIONS}-dimensional vector`)
  }
  return value as number[]
}

export function getLocalOllamaUrl() {
  const base = new URL(process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434')
  if (base.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
    throw new Error('Ollama must use a local HTTP endpoint')
  }
  return base
}
