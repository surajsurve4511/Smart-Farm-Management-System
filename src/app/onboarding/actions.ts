'use server'

import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { query } from '@/lib/db'
import { transaction } from '@/lib/transaction'
import { DEFAULT_PERSONA_MODULES, type OperationalPersona } from '@/lib/navigation'
import { revalidatePath } from 'next/cache'

const personaEnum = z.enum([
  'personal_plants',
  'homestead_garden',
  'commercial_nursery',
  'broadacre_crops',
  'animal_husbandry',
  'mixed_operations',
])

const onboardingSchema = z.object({
  persona: personaEnum,
  operationName: z.string().trim().min(1).max(120),
  operationScale: z.string().trim().max(100).optional(),
  primaryFocus: z.string().trim().max(150).optional(),
  enabledModules: z.array(z.string()).optional(),
  initialSeed: z.object({
    name: z.string().trim().max(100).optional(),
    detail: z.string().trim().max(100).optional(),
  }).optional(),
})

export type OnboardingInput = z.infer<typeof onboardingSchema>

export async function getOnboardingStateAction() {
  const user = await getCurrentUser()
  if (!user) return { authenticated: false, onboardingCompleted: false, persona: null }

  const userRes = await query(
    'SELECT onboarding_completed, active_persona FROM public.users WHERE id = $1',
    [user.id]
  )
  if (userRes.rowCount === 0) {
    return { authenticated: false, onboardingCompleted: false, persona: null }
  }

  const row = userRes.rows[0]
  const settingsRes = await query(
    'SELECT * FROM public.tenant_persona_settings WHERE user_id = $1',
    [user.id]
  )

  return {
    authenticated: true,
    onboardingCompleted: Boolean(row.onboarding_completed),
    persona: (row.active_persona as OperationalPersona) || 'broadacre_crops',
    settings: settingsRes.rows[0] || null,
  }
}

export async function completeOnboardingAction(rawInput: OnboardingInput) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: 'Unauthorized: You must be logged in to complete onboarding.' }
  }

  const parsed = onboardingSchema.safeParse(rawInput)
  if (!parsed.success) {
    return { error: 'Invalid configuration: Please review your selections and try again.' }
  }

  const data = parsed.data
  const defaultModules = DEFAULT_PERSONA_MODULES[data.persona] || []
  const modulesToEnable = data.enabledModules && data.enabledModules.length > 0
    ? data.enabledModules
    : defaultModules

  try {
    const result = await transaction(async (client) => {
      // 1. Resolve or Auto-Provision Parent Farm (CODE-12 Hardening)
      let farmId: string
      const existingFarm = await client.query(
        'SELECT id FROM public.farms WHERE farmer_id = $1 LIMIT 1',
        [user.id]
      )

      if (existingFarm.rowCount && existingFarm.rowCount > 0) {
        farmId = existingFarm.rows[0].id
        await client.query(
          'UPDATE public.farms SET name = COALESCE(NULLIF($1, \'\'), name) WHERE id = $2',
          [data.operationName, farmId]
        )
      } else {
        const newFarmId = crypto.randomUUID()
        const farmRes = await client.query(
          `INSERT INTO public.farms (id, farmer_id, name, total_area_acres)
           VALUES ($1, $2, $3, $4)
           RETURNING id`,
          [
            newFarmId,
            user.id,
            data.operationName || 'My Primary Operation',
            data.persona === 'personal_plants' ? 0.01 : 1.0,
          ]
        )
        farmId = farmRes.rows[0].id
      }

      // 2. Provision initial seed entity based on persona
      if (data.persona === 'personal_plants' && data.initialSeed?.name) {
        await client.query(
          `INSERT INTO public.personal_plants 
           (farm_id, farmer_id, plant_nickname, species, pot_size_inches, light_exposure)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            farmId,
            user.id,
            data.initialSeed.name,
            data.initialSeed.detail || 'Indoor Specimen',
            8,
            'bright_indirect',
          ]
        )
      } else if (data.persona === 'homestead_garden' && data.initialSeed?.name) {
        await client.query(
          `INSERT INTO public.homestead_beds 
           (farm_id, farmer_id, bed_label, length_feet, width_feet, primary_crops)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            farmId,
            user.id,
            data.initialSeed.name,
            8,
            4,
            [data.initialSeed.detail || 'Mixed Vegetables'],
          ]
        )
      } else if (data.persona === 'commercial_nursery' && data.initialSeed?.name) {
        await client.query(
          `INSERT INTO public.nursery_facilities 
           (farm_id, farmer_id, facility_name, facility_type, total_tray_capacity)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            farmId,
            user.id,
            data.initialSeed.name,
            'greenhouse',
            1000,
          ]
        )
      } else if (['broadacre_crops', 'animal_husbandry', 'mixed_operations'].includes(data.persona) && data.initialSeed?.name) {
        await client.query(
          `INSERT INTO public.plots 
           (farm_id, farmer_id, name, area_acres, current_crop, crop_stage)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            farmId,
            user.id,
            data.initialSeed.name,
            1.0,
            data.initialSeed.detail || 'Primary Crop',
            'vegetative',
          ]
        )
      }

      // 3. Upsert Tenant Persona Settings
      await client.query(
        `INSERT INTO public.tenant_persona_settings 
         (user_id, active_persona, operation_name, operation_scale, primary_focus, enabled_modules, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           active_persona = EXCLUDED.active_persona,
           operation_name = EXCLUDED.operation_name,
           operation_scale = EXCLUDED.operation_scale,
           primary_focus = EXCLUDED.primary_focus,
           enabled_modules = EXCLUDED.enabled_modules,
           updated_at = NOW()`,
        [
          user.id,
          data.persona,
          data.operationName,
          data.operationScale || '',
          data.primaryFocus || '',
          JSON.stringify(modulesToEnable),
        ]
      )

      // 4. Mark Onboarding as Completed on User record
      await client.query(
        `UPDATE public.users 
         SET onboarding_completed = TRUE, active_persona = $1
         WHERE id = $2`,
        [data.persona, user.id]
      )

      return { farmId, persona: data.persona }
    })

    try {
      revalidatePath('/', 'layout')
    } catch {
      // Safe outside Next.js request lifecycle in unit tests
    }

    return { success: true, ...result }
  } catch (error: any) {
    console.error('Onboarding transaction failed:', error)
    return { error: 'Failed to save setup. Please try again.' }
  }
}
