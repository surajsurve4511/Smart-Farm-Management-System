'use server'

/** Validated authentication actions with atomic registration. Codex, 2026-10-26. */
import { query } from '@/lib/db'
import { transaction } from '@/lib/transaction'
import { hashPassword, verifyPassword, createSessionToken, setAuthCookie, clearAuthCookie } from '@/lib/auth'
import { loginSchema, signupSchema } from '@/lib/validation'
import { revalidatePath } from 'next/cache'

export async function loginAction(input: unknown) {
  const parsed = loginSchema.safeParse(input)
  if (!parsed.success) return { error: 'Invalid email or password' }
  try {
    const { email, password } = parsed.data
    const result = await query('SELECT id, email, password_hash, full_name, role FROM public.users WHERE email = $1', [email])
    const user = result.rows[0]
    if (!user || !await verifyPassword(password, user.password_hash)) return { error: 'Invalid email or password' }
    const token = await createSessionToken({ id: user.id, email: user.email, fullName: user.full_name, role: user.role })
    await setAuthCookie(token)
    revalidatePath('/', 'layout')
    return { success: true }
  } catch { return { error: 'Unable to sign in. Please try again.' } }
}

export async function signupAction(input: unknown) {
  const parsed = signupSchema.safeParse(input)
  if (!parsed.success) return { error: 'Please check your registration details.' }
  try {
    const form = parsed.data
    const passwordHash = await hashPassword(form.password)
    // Use one connection: a failed profile insert or signing step must not leave an orphan user.
    const token = await transaction(async client => {
      const result = await client.query(
        `INSERT INTO public.users (email, password_hash, full_name, role)
         VALUES ($1, $2, $3, 'farmer') RETURNING id, email, full_name, role`,
        [form.email, passwordHash, form.fullName]
      )
      const user = result.rows[0]
      await client.query(
        `INSERT INTO public.farmer_profiles (id, full_name, state, district, village, land_holding_acres, farming_type)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [user.id, form.fullName, form.state || 'Maharashtra', form.district || null, form.village || null,
          form.landHolding ? Number(form.landHolding) : null, form.farmingType || 'mixed']
      )
      return createSessionToken({ id: user.id, email: user.email, fullName: user.full_name, role: user.role })
    })
    await setAuthCookie(token)
    revalidatePath('/', 'layout')
    return { success: true }
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
      return { error: 'An account with this email already exists' }
    }
    return { error: 'Unable to create your account. Please try again.' }
  }
}

export async function logoutAction() {
  await clearAuthCookie()
  revalidatePath('/', 'layout')
  return { success: true }
}
