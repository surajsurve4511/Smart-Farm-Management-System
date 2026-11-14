import { beforeEach, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
const mocks = vi.hoisted(() => ({ user: vi.fn(), generate: vi.fn() }))
vi.mock('@/lib/auth', () => ({ getCurrentUser: mocks.user }))
vi.mock('@google/genai', () => ({ GoogleGenAI: class { models = { generateContent: mocks.generate } } }))
import { POST } from '../../src/app/api/analyze-frame/route'
import { consumeImageBudget } from '../../src/lib/rate-limit'
import { readImageRequest, MAX_IMAGE_REQUEST_BYTES } from '../../src/lib/image-request'

const image = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0xff, 0xd9]).toString('base64')
function request(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest('http://localhost/api/analyze-frame', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
}
beforeEach(() => { vi.clearAllMocks(); mocks.user.mockResolvedValue({ id: crypto.randomUUID() }); vi.stubEnv('GEMINI_API_KEY', 'test-only'); mocks.generate.mockResolvedValue({ text: 'Example result' }) })
it('rejects anonymous callers without invoking Gemini', async () => {
  mocks.user.mockResolvedValue(null)
  expect((await POST(request({ image }))).status).toBe(401)
  expect(mocks.generate).not.toHaveBeenCalled()
})
it('accepts authenticated valid image requests', async () => {
  const response = await POST(request({ image }))
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ analysis: 'Example result' })
})
it.each([{}, null, { image: 123 }, { image: 'not base64' }, { image: Buffer.from('not a jpeg').toString('base64') }])('rejects invalid images without a paid call', async body => {
  expect((await POST(request(body))).status).toBe(400)
  expect(mocks.generate).not.toHaveBeenCalled()
})
it('rejects a cross-origin browser request', async () => {
  expect((await POST(request({ image }, { origin: 'https://other.example' }))).status).toBe(403)
  expect(mocks.generate).not.toHaveBeenCalled()
})
it('rejects unsupported content types', async () => {
  expect((await POST(request({ image }, { 'content-type': 'text/plain' }))).status).toBe(415)
})
it('counts actual body bytes rather than trusting content length', async () => {
  const response = await POST(request({ image: 'a'.repeat(MAX_IMAGE_REQUEST_BYTES) }, { 'content-length': '10' }))
  expect(response.status).toBe(413)
  expect(mocks.generate).not.toHaveBeenCalled()
})
it('returns a client error for malformed JSON', async () => {
  const invalid = new Request('http://localhost/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })
  await expect(readImageRequest(invalid)).rejects.toMatchObject({ status: 400 })
})
it('hides provider errors and API keys', async () => {
  mocks.generate.mockRejectedValue(new Error('secret API key detail'))
  const response = await POST(request({ image }))
  expect(response.status).toBe(500)
  expect(await response.text()).not.toContain('secret')
})
it('enforces the account budget and publishes a retry interval', async () => {
  const id = crypto.randomUUID()
  mocks.user.mockResolvedValue({ id })
  for (let i = 0; i < 12; i++) expect(consumeImageBudget(id)).toBe(true)
  const response = await POST(request({ image }))
  expect(response.status).toBe(429)
  expect(response.headers.get('retry-after')).toBe('60')
  expect(mocks.generate).not.toHaveBeenCalled()
})
it('reopens a request window after expiration and isolates accounts', () => {
  const id = crypto.randomUUID()
  const now = Date.now()
  for (let i = 0; i < 12; i++) expect(consumeImageBudget(id, now)).toBe(true)
  expect(consumeImageBudget(id, now + 1)).toBe(false)
  expect(consumeImageBudget(crypto.randomUUID(), now + 1)).toBe(true)
  expect(consumeImageBudget(id, now + 60_000)).toBe(true)
})
