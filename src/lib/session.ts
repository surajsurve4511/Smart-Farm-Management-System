/** Shared JWT contract for middleware and server actions. Codex, 2026-10-26. */
import { SignJWT, jwtVerify } from 'jose'
import { z } from 'zod'

export const AUTH_COOKIE_NAME = 'sf_session'
const sessionSchema = z.object({
  id: z.uuid(), email: z.email(), fullName: z.string().trim().min(1).max(200),
  role: z.enum(['farmer', 'admin']),
})
export type UserSession = z.infer<typeof sessionSchema>

/** Require an explicit signing key; never accept a known fallback or example key. */
function signingKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET
  if (!secret || new TextEncoder().encode(secret).length < 32 || /^(your-|smart-farm-os-default)/.test(secret)) {
    throw new Error('AUTH_SECRET must be configured with at least 32 random bytes')
  }
  return new TextEncoder().encode(secret)
}

/** Sign only validated identity claims with a bounded lifetime. */
export async function createSessionToken(user: UserSession): Promise<string> {
  return new SignJWT(sessionSchema.parse(user))
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('7d').sign(signingKey())
}

/** Reject malformed, expired, unsigned, or incorrectly configured sessions. */
export async function verifySessionToken(token: string): Promise<UserSession | null> {
  try {
    const { payload } = await jwtVerify(token, signingKey(), { algorithms: ['HS256'], requiredClaims: ['exp', 'iat'] })
    const parsed = sessionSchema.safeParse(payload)
    return parsed.success ? parsed.data : null
  } catch { return null }
}
