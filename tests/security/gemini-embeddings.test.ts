import { afterEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ embedContent: vi.fn() }))

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    models = { embedContent: mocks.embedContent }
  },
}))

afterEach(() => {
  vi.resetModules()
  vi.unstubAllEnvs()
  mocks.embedContent.mockReset()
})

it.each([
  ['query', 'RETRIEVAL_QUERY'],
  ['document', 'RETRIEVAL_DOCUMENT'],
] as const)('uses Gemini retrieval task %s and normalizes vectors', async (purpose, taskType) => {
  vi.stubEnv('EMBEDDING_PROVIDER', 'gemini')
  vi.stubEnv('GEMINI_API_KEY', 'test-api-key')
  mocks.embedContent.mockResolvedValue({ embeddings: [{ values: [3, 4, ...Array(766).fill(0)] }] })
  const { embedText } = await import('../../src/lib/embeddings')

  const vector = await embedText('Rice crop', purpose)

  expect(vector).toHaveLength(768)
  expect(vector.slice(0, 2)).toEqual([0.6, 0.8])
  expect(mocks.embedContent).toHaveBeenCalledWith(expect.objectContaining({
    model: 'gemini-embedding-001',
    contents: 'Rice crop',
    config: expect.objectContaining({ taskType, outputDimensionality: 768 }),
  }))
})

it('requires a Gemini API key when Gemini embeddings are selected', async () => {
  vi.stubEnv('EMBEDDING_PROVIDER', 'gemini')
  vi.stubEnv('GEMINI_API_KEY', '')
  const { embedText } = await import('../../src/lib/embeddings')

  await expect(embedText('Rice crop')).rejects.toThrow('GEMINI_API_KEY is required')
  expect(mocks.embedContent).not.toHaveBeenCalled()
})
