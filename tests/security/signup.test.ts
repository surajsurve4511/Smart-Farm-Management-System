import { beforeEach, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ sql: vi.fn(), release: vi.fn(), connect: vi.fn(), hash: vi.fn(), sign: vi.fn(), cookie: vi.fn() }))
vi.mock('@/lib/db', () => ({ query: mocks.sql, pool: { connect: mocks.connect } }))
vi.mock('@/lib/auth', () => ({ hashPassword: mocks.hash, createSessionToken: mocks.sign, setAuthCookie: mocks.cookie, verifyPassword: vi.fn(), clearAuthCookie: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
import { signupAction, loginAction } from '../../src/app/(auth)/actions'

const form = { fullName: ' Test Farmer ', email: 'TEST@example.com', password: 'long-enough', landHolding: '2.5' }
beforeEach(() => {
  vi.resetAllMocks()
  mocks.connect.mockResolvedValue({ query: mocks.sql, release: mocks.release })
  mocks.hash.mockResolvedValue('hashed')
  mocks.sign.mockResolvedValue('signed-token')
  mocks.sql.mockImplementation(async (sql: string) => sql.includes('INSERT INTO public.users') ? { rows: [{ id: 'user', email: 'test@example.com', full_name: 'Test Farmer', role: 'farmer' }] } : { rows: [] })
})
it('commits user and profile on the same connection before setting the session cookie', async () => {
  expect(await signupAction(form)).toEqual({ success: true })
  expect(mocks.connect).toHaveBeenCalledTimes(1)
  expect(mocks.sql.mock.calls.map(([sql]) => sql.split(/\s+/)[0])).toEqual(['BEGIN', 'INSERT', 'INSERT', 'COMMIT'])
  expect(mocks.sql.mock.calls[1][1]).toEqual(['test@example.com', 'hashed', 'Test Farmer'])
  expect(mocks.cookie).toHaveBeenCalledWith('signed-token')
  expect(mocks.release).toHaveBeenCalledTimes(1)
})
it('rolls back user creation when profile insertion fails and hides database details', async () => {
  mocks.sql.mockImplementation(async (sql: string) => {
    if (sql.includes('farmer_profiles')) throw new Error('private connection and table details')
    return { rows: [{ id: 'user' }] }
  })
  expect(await signupAction(form)).toEqual({ error: 'Unable to create your account. Please try again.' })
  expect(mocks.sql).toHaveBeenLastCalledWith('ROLLBACK')
  expect(mocks.sql).not.toHaveBeenCalledWith('COMMIT')
  expect(mocks.cookie).not.toHaveBeenCalled()
  expect(mocks.release).toHaveBeenCalledTimes(1)
})
it('rolls back registration if session signing cannot complete', async () => {
  mocks.sign.mockRejectedValue(new Error('AUTH_SECRET missing'))
  await signupAction(form)
  expect(mocks.sql).toHaveBeenLastCalledWith('ROLLBACK')
  expect(mocks.cookie).not.toHaveBeenCalled()
})
it('handles a concurrent duplicate email without leaking a database error', async () => {
  mocks.sql.mockImplementation(async (sql: string) => { if (sql.includes('INSERT')) throw { code: '23505' }; return {} })
  expect(await signupAction(form)).toEqual({ error: 'An account with this email already exists' })
  expect(mocks.sql).toHaveBeenLastCalledWith('ROLLBACK')
})
it.each([null, {}, { ...form, email: 'invalid' }, { ...form, password: 'tiny' }, { ...form, password: 'é'.repeat(37) }, { ...form, landHolding: 'NaN' }, { ...form, landHolding: '-1' }, { ...form, farmingType: 'invalid' }, { ...form, fullName: '  ' }])('rejects invalid registration before hashing or database work', async input => {
  expect(await signupAction(input)).toHaveProperty('error')
  expect(mocks.hash).not.toHaveBeenCalled()
  expect(mocks.connect).not.toHaveBeenCalled()
})
it('returns a generic login error when the database fails', async () => {
  mocks.sql.mockRejectedValue(new Error('private database hostname'))
  expect(await loginAction({ email: form.email, password: form.password })).toEqual({ error: 'Unable to sign in. Please try again.' })
})
