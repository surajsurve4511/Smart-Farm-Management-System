import { beforeEach, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ cookies: vi.fn(), query: vi.fn(), verify: vi.fn() }))
vi.mock('next/headers', () => ({ cookies: mocks.cookies }))
vi.mock('@/lib/db', () => ({ query: mocks.query }))
vi.mock('@/lib/session', () => ({ AUTH_COOKIE_NAME: 'sf_session', verifySessionToken: mocks.verify, createSessionToken: vi.fn() }))
import { getCurrentUser } from '../../src/lib/auth'
const session = { id: '11111111-1111-4111-8111-111111111111', email: 'test@example.com', fullName: 'Farmer', role: 'farmer' }
beforeEach(() => { vi.resetAllMocks(); mocks.cookies.mockResolvedValue({ get: () => ({ value: 'token' }) }); mocks.verify.mockResolvedValue(session); mocks.query.mockResolvedValue({ rowCount: 1 }) })
it('accepts a signed session only for an existing account', async () => {
  expect(await getCurrentUser()).toEqual(session)
  expect(mocks.query).toHaveBeenCalledWith('SELECT id FROM public.users WHERE id = $1', [session.id])
})
it('rejects a signed token for a deleted or nonexistent account', async () => {
  mocks.query.mockResolvedValue({ rowCount: 0 })
  expect(await getCurrentUser()).toBeNull()
})
it('rejects invalid signatures before database access', async () => {
  mocks.verify.mockResolvedValue(null)
  expect(await getCurrentUser()).toBeNull()
  expect(mocks.query).not.toHaveBeenCalled()
})
it('fails closed if the database cannot verify the account', async () => {
  mocks.query.mockRejectedValue(new Error('unavailable'))
  expect(await getCurrentUser()).toBeNull()
})
