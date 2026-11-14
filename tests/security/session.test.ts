import { afterEach, describe, expect, it, vi } from 'vitest'
import { SignJWT } from 'jose'
import { createSessionToken, verifySessionToken } from '../../src/lib/session'

const secret = 'test-only-random-key-with-at-least-32-bytes'
const user = { id: '11111111-1111-4111-8111-111111111111', email: 'farmer@example.com', fullName: 'Test Farmer', role: 'farmer' as const }
afterEach(() => vi.unstubAllEnvs())

describe('session signing boundary', () => {
  it('round trips validated identity claims', async () => {
    vi.stubEnv('AUTH_SECRET', secret)
    expect(await verifySessionToken(await createSessionToken(user))).toEqual(user)
  })
  it.each(['', 'short', 'smart-farm-os-default-secret-key-32-chars-long', 'your-random-32-byte-secret-key-here'])('fails closed for an absent or unsafe key: %s', async value => {
    vi.stubEnv('AUTH_SECRET', value)
    await expect(createSessionToken(user)).rejects.toThrow('AUTH_SECRET')
    expect(await verifySessionToken('invalid')).toBeNull()
  })
  it('rejects tampering and tokens signed with another key', async () => {
    vi.stubEnv('AUTH_SECRET', secret)
    const token = await createSessionToken(user)
    vi.stubEnv('AUTH_SECRET', 'another-test-key-longer-than-thirty-two-bytes')
    expect(await verifySessionToken(token)).toBeNull()
  })
  it.each([
    { ...user, id: 'not-a-uuid' }, { ...user, role: 'superuser' }, { ...user, email: null },
  ])('rejects signed but invalid identity claims', async claims => {
    vi.stubEnv('AUTH_SECRET', secret)
    const token = await new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1h').sign(new TextEncoder().encode(secret))
    expect(await verifySessionToken(token)).toBeNull()
  })
  it('rejects tokens without expiration and expired tokens', async () => {
    vi.stubEnv('AUTH_SECRET', secret)
    const noExpiry = await new SignJWT(user).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().sign(new TextEncoder().encode(secret))
    const expired = await new SignJWT(user).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1s ago').sign(new TextEncoder().encode(secret))
    expect(await verifySessionToken(noExpiry)).toBeNull()
    expect(await verifySessionToken(expired)).toBeNull()
  })
})
