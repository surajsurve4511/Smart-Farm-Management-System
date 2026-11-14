import { GoogleGenAI } from '@google/genai'
import 'server-only'

type EmbeddingProvider = 'gemini' | 'ollama'
type EmbeddingPurpose = 'document' | 'query'

const GEMINI_MODEL = 'gemini-embedding-001'
const GEMINI_MODEL_ID = `gemini:${GEMINI_MODEL}:768:retrieval-v1`
const FALLBACK_MODELS = ['qwen3-embedding:8b']
export const EMBEDDING_DIMENSIONS = 768
export const EMBEDDING_PROVIDER = getEmbeddingProvider()
export const EMBEDDING_MODEL = EMBEDDING_PROVIDER === 'gemini'
  ? GEMINI_MODEL
  : process.env.OLLAMA_EMBEDDING_MODEL || 'nomic-embed-text:v1.5'
export const EMBEDDING_MODEL_ID = EMBEDDING_PROVIDER === 'gemini'
  ? GEMINI_MODEL_ID
  : `ollama:${EMBEDDING_MODEL}:search-prefix-v1`

let geminiClient: GoogleGenAI | undefined

export async function embedTextWithFallback(text: string, purpose: EmbeddingPurpose = 'document') {
  if (!text.trim()) throw new Error('Embedding input must not be empty')
  if (EMBEDDING_PROVIDER === 'gemini') return embedWithGemini(text, purpose)
  return embedWithOllamaFallback(text, purpose)
}

export async function embedText(text: string, purpose: EmbeddingPurpose = 'document') {
  return (await embedTextWithFallback(text, purpose)).vector
}

async function embedWithGemini(text: string, purpose: EmbeddingPurpose) {
  const response = await getGeminiClient().models.embedContent({
    model: GEMINI_MODEL,
    contents: text,
    config: {
      taskType: purpose === 'query' ? 'RETRIEVAL_QUERY' : 'RETRIEVAL_DOCUMENT',
      outputDimensionality: EMBEDDING_DIMENSIONS,
      abortSignal: AbortSignal.timeout(30_000),
    },
  })
  const vector = normalizeVector(response.embeddings?.[0]?.values)
  return { vector, modelId: GEMINI_MODEL_ID, model: GEMINI_MODEL, failures: [] as string[] }
}

async function embedWithOllamaFallback(text: string, purpose: EmbeddingPurpose) {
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

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY is required for Gemini embeddings')
  geminiClient ??= new GoogleGenAI({ apiKey })
  return geminiClient
}

async function requestEmbedding(text: string, purpose: EmbeddingPurpose, model: string) {
  const base = getLocalOllamaUrl()
  const response = await fetch(new URL('/api/embed', base), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, input: `search_${purpose}: ${text}`, dimensions: EMBEDDING_DIMENSIONS, truncate: false, keep_alive: '5m', options: { num_thread: 4 } }),
    signal: AbortSignal.timeout(90_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const payload: unknown = await response.json()
  const value = payload && typeof payload === 'object' && 'embeddings' in payload
    ? (payload as { embeddings?: unknown[] }).embeddings?.[0]
    : undefined
  return validateVector(value)
}

function normalizeVector(value: unknown): number[] {
  const vector = validateVector(value)
  const magnitude = Math.sqrt(vector.reduce((sum, item) => sum + item * item, 0))
  if (magnitude === 0) throw new Error('Embedding model returned a zero vector')
  return vector.map(item => item / magnitude)
}

function validateVector(value: unknown): number[] {
  if (!Array.isArray(value) || value.length !== EMBEDDING_DIMENSIONS ||
      !value.every(item => typeof item === 'number' && Number.isFinite(item)) || value.every(item => item === 0)) {
    throw new Error(`model did not return a valid ${EMBEDDING_DIMENSIONS}-dimensional vector`)
  }
  return value as number[]
}

function getEmbeddingProvider(): EmbeddingProvider {
  const configured = process.env.EMBEDDING_PROVIDER?.trim().toLowerCase()
  if (configured === 'gemini' || configured === 'ollama') return configured
  if (configured) throw new Error('EMBEDDING_PROVIDER must be "gemini" or "ollama"')
  return process.env.VERCEL === '1' ? 'gemini' : 'ollama'
}

export function getLocalOllamaUrl() {
  const base = new URL(process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434')
  if (base.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) {
    throw new Error('Ollama must use a local HTTP endpoint')
  }
  return base
}
