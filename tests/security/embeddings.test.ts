import { afterEach, expect, it, vi } from 'vitest'
import { embedText, EMBEDDING_MODEL } from '../../src/lib/embeddings'
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })
it.each(['query', 'document'] as const)('uses local Ollama and the %s retrieval prefix', async purpose => {
  const vector = Array(768).fill(0.1)
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ embeddings: [vector] }) })
  vi.stubGlobal('fetch', fetcher)
  expect(await embedText('Rice crop', purpose)).toEqual(vector)
  const [url, options] = fetcher.mock.calls[0]
  expect(url.href).toBe('http://127.0.0.1:11434/api/embed')
  expect(JSON.parse(options.body)).toMatchObject({ model: EMBEDDING_MODEL, input: `search_${purpose}: Rice crop`, truncate: false })
})
it.each([[], Array(384).fill(1), Array(768).fill(0), Array(768).fill('bad')])('rejects malformed vectors', async vector => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ embeddings: [vector] }) }))
  await expect(embedText('test')).rejects.toThrow('invalid 768-dimensional')
})
it('never sends embedding data to a remote host', async () => {
  vi.stubEnv('OLLAMA_BASE_URL', 'https://example.com')
  const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher)
  await expect(embedText('private farm data')).rejects.toThrow('local HTTP endpoint')
  expect(fetcher).not.toHaveBeenCalled()
})
it('surfaces server failures without a cloud fallback', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }))
  await expect(embedText('test')).rejects.toThrow('HTTP 503')
})
