import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { query } from './db'

export { AUTH_COOKIE_NAME, createSessionToken, verifySessionToken } from './session'
export type { UserSession } from './session'
import { AUTH_COOKIE_NAME, verifySessionToken, type UserSession } from './session'

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(password, salt)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

function useSecureAuthCookie() {
  if (process.env.COOKIE_SECURE !== undefined && process.env.COOKIE_SECURE !== '') {
    return process.env.COOKIE_SECURE === 'true'
  }
  return process.env.NODE_ENV === 'production'
}

export async function getCurrentUser(): Promise<UserSession | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value
    if (!token) return null
    const session = await verifySessionToken(token)
    if (!session) return null
    const result = await query('SELECT id FROM public.users WHERE id = $1', [session.id])
    return result.rowCount === 1 ? session : null
  } catch {
    return null
  }
}

export async function setAuthCookie(token: string) {
  const cookieStore = await cookies()
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: useSecureAuthCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  })
}

export async function clearAuthCookie() {
  const cookieStore = await cookies()
  cookieStore.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: useSecureAuthCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}
