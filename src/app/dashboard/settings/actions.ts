'use server'

import { embedText, EMBEDDING_MODEL, EMBEDDING_PROVIDER } from '@/lib/embeddings'
import { query } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import type { FarmerProfile } from '@/lib/types'

export async function getProfile(): Promise<FarmerProfile | null> {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const res = await query<FarmerProfile>(
    'SELECT * FROM public.farmer_profiles WHERE id = $1',
    [user.id]
  )

  const profile = res.rows[0]
  if (!profile) return null

  return {
    ...profile,
    land_holding_acres: profile.land_holding_acres !== null && profile.land_holding_acres !== undefined ? Number(profile.land_holding_acres) : null,
  }
}

export async function updateProfile(formData: {
  full_name: string
  phone: string | null
  village: string | null
  district: string | null
  state: string
  land_holding_acres: number | null
  farming_type: 'organic' | 'conventional' | 'mixed'
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await query(
    `UPDATE public.farmer_profiles
     SET full_name = $1,
         phone = $2,
         village = $3,
         district = $4,
         state = $5,
         land_holding_acres = $6,
         farming_type = $7,
         updated_at = NOW()
     WHERE id = $8`,
    [
      formData.full_name,
      formData.phone,
      formData.village,
      formData.district,
      formData.state,
      formData.land_holding_acres,
      formData.farming_type,
      user.id,
    ]
  )

  revalidatePath('/dashboard/settings')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function getApiStatus() {
  if (!(await getCurrentUser())) throw new Error('Not authenticated')
  const results: { name: string; status: 'connected' | 'error'; latencyMs: number }[] = []
  const databaseLabel = process.env.VERCEL === '1' ? 'Supabase PostgreSQL' : 'PostgreSQL'
  const vectorLabel = process.env.VERCEL === '1' ? 'Supabase pgvector' : 'pgvector'

  // Check the configured PostgreSQL database.
  const dbStart = Date.now()
  try {
    await query('SELECT 1')
    results.push({ name: databaseLabel, status: 'connected', latencyMs: Date.now() - dbStart })
  } catch {
    results.push({ name: databaseLabel, status: 'error', latencyMs: Date.now() - dbStart })
  }

  // Check pgvector in the configured database.
  const vecStart = Date.now()
  try {
    const vecRes = await query("SELECT extname FROM pg_extension WHERE extname = 'vector'")
    const hasVector = vecRes.rows.length > 0
    results.push({
      name: vectorLabel,
      status: hasVector ? 'connected' : 'error',
      latencyMs: Date.now() - vecStart,
    })
  } catch {
    results.push({ name: vectorLabel, status: 'error', latencyMs: Date.now() - vecStart })
  }

  const localStart = Date.now()
  try {
    await embedText('Farm system health check', 'query')
    results.push({ name: `${EMBEDDING_PROVIDER === 'gemini' ? 'Gemini Embeddings' : 'Local Ollama'} · ${EMBEDDING_MODEL}`, status: 'connected', latencyMs: Date.now() - localStart })
  } catch {
    results.push({ name: `${EMBEDDING_PROVIDER === 'gemini' ? 'Gemini Embeddings' : 'Local Ollama'} · ${EMBEDDING_MODEL}`, status: 'error', latencyMs: Date.now() - localStart })
  }

  // Check Gemini
  results.push({
    name: 'Gemini 2.5 Flash',
    status: process.env.GEMINI_API_KEY ? 'connected' : 'error',
    latencyMs: 0,
  })

  // Check Market API
  results.push({
    name: 'Market Price API',
    status: process.env.MARKET_PRICE_API_KEY ? 'connected' : 'error',
    latencyMs: 0,
  })

  // Check Weather API
  results.push({
    name: 'Weather API',
    status: process.env.WEATHER_API_KEY ? 'connected' : 'error',
    latencyMs: 0,
  })

  return results
}

export async function getFarmsForSettings() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const [farmsRes, plotsRes] = await Promise.all([
    query('SELECT * FROM public.farms WHERE farmer_id = $1 ORDER BY created_at DESC', [user.id]),
    query('SELECT * FROM public.plots WHERE farmer_id = $1 ORDER BY created_at ASC', [user.id]),
  ])

  const farms = farmsRes.rows || []
  const plots = plotsRes.rows || []

  return farms.map((farm) => ({
    ...farm,
    plots: plots.filter((p) => p.farm_id === farm.id),
  }))
}

export async function getPersonaSettings() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const userRes = await query('SELECT active_persona FROM public.users WHERE id = $1', [user.id])
  const activePersona = userRes.rows[0]?.active_persona || 'broadacre_crops'

  const settingsRes = await query('SELECT * FROM public.tenant_persona_settings WHERE user_id = $1', [user.id])
  const settings = settingsRes.rows[0] || null

  return {
    activePersona,
    operationName: settings?.operation_name || '',
    operationScale: settings?.operation_scale || '',
    primaryFocus: settings?.primary_focus || '',
    enabledModules: Array.isArray(settings?.enabled_modules) ? settings.enabled_modules : null,
  }
}

export async function updatePersonaSettings(data: {
  persona: string
  enabledModules: string[]
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await query('UPDATE public.users SET active_persona = $1 WHERE id = $2', [data.persona, user.id])

  await query(
    `INSERT INTO public.tenant_persona_settings (user_id, active_persona, enabled_modules, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       active_persona = EXCLUDED.active_persona,
       enabled_modules = EXCLUDED.enabled_modules,
       updated_at = NOW()`,
    [user.id, data.persona, JSON.stringify(data.enabledModules)]
  )

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/settings')
  return { success: true }
}
