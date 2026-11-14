'use server'

import { query } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { plotSchema } from '@/lib/validation'

export async function getFarms() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const [farmsRes, plotsRes] = await Promise.all([
    query(
      'SELECT * FROM public.farms WHERE farmer_id = $1 ORDER BY created_at DESC',
      [user.id]
    ),
    query(
      'SELECT * FROM public.plots WHERE farmer_id = $1 ORDER BY created_at ASC',
      [user.id]
    ),
  ])

  const farms = farmsRes.rows || []
  const plots = plotsRes.rows || []

  return farms.map((farm) => ({
    ...farm,
    plots: plots.filter((p) => p.farm_id === farm.id),
  }))
}

export async function createFarm(formData: {
  name: string
  total_area_acres: number | null
  soil_type: string | null
  water_source: string | null
  location_lat?: number | null
  location_lng?: number | null
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const res = await query(
    `INSERT INTO public.farms (
       farmer_id, name, total_area_acres, soil_type, water_source, location_lat, location_lng
     ) VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      user.id,
      formData.name,
      formData.total_area_acres,
      formData.soil_type,
      formData.water_source,
      formData.location_lat || null,
      formData.location_lng || null,
    ]
  )

  revalidatePath('/dashboard/farms')
  revalidatePath('/dashboard')
  return res.rows[0]
}

export async function updateFarm(
  id: string,
  formData: {
    name?: string
    total_area_acres?: number | null
    soil_type?: string | null
    water_source?: string | null
  }
) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await query(
    `UPDATE public.farms
     SET name = COALESCE($1, name),
         total_area_acres = COALESCE($2, total_area_acres),
         soil_type = COALESCE($3, soil_type),
         water_source = COALESCE($4, water_source)
     WHERE id = $5 AND farmer_id = $6`,
    [
      formData.name ?? null,
      formData.total_area_acres ?? null,
      formData.soil_type ?? null,
      formData.water_source ?? null,
      id,
      user.id,
    ]
  )

  revalidatePath('/dashboard/farms')
  return { success: true }
}

export async function deleteFarm(id: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await query('DELETE FROM public.plots WHERE farm_id = $1 AND farmer_id = $2', [id, user.id])
  await query('DELETE FROM public.farms WHERE id = $1 AND farmer_id = $2', [id, user.id])

  revalidatePath('/dashboard/farms')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function createPlot(formData: {
  farm_id: string
  name: string
  area_acres: number | null
  current_crop: string | null
  crop_stage: string | null
  sowing_date: string | null
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const data = plotSchema.parse(formData)
  const res = await query(
    `INSERT INTO public.plots (
       farm_id, farmer_id, name, area_acres, current_crop, crop_stage, sowing_date
     ) SELECT id, $2, $3, $4, $5, $6, $7 FROM public.farms
       WHERE id = $1 AND farmer_id = $2
     RETURNING *`,
    [
      data.farm_id,
      user.id,
      data.name,
      data.area_acres,
      data.current_crop,
      data.crop_stage,
      data.sowing_date || null,
    ]
  )

  if (res.rowCount !== 1) throw new Error('Farm not found')
  revalidatePath('/dashboard/farms')
  return res.rows[0]
}

export async function updatePlot(
  id: string,
  formData: {
    name?: string
    area_acres?: number | null
    current_crop?: string | null
    crop_stage?: string | null
    sowing_date?: string | null
  }
) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await query(
    `UPDATE public.plots
     SET name = COALESCE($1, name),
         area_acres = COALESCE($2, area_acres),
         current_crop = COALESCE($3, current_crop),
         crop_stage = COALESCE($4, crop_stage),
         sowing_date = COALESCE($5, sowing_date)
     WHERE id = $6 AND farmer_id = $7`,
    [
      formData.name ?? null,
      formData.area_acres ?? null,
      formData.current_crop ?? null,
      formData.crop_stage ?? null,
      formData.sowing_date ?? null,
      id,
      user.id,
    ]
  )

  revalidatePath('/dashboard/farms')
  return { success: true }
}

export async function deletePlot(id: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await query('DELETE FROM public.plots WHERE id = $1 AND farmer_id = $2', [id, user.id])

  revalidatePath('/dashboard/farms')
  return { success: true }
}
