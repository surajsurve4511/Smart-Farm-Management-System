"use server"

import { query } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function getPersonalPlants() {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  const res = await query(
    "SELECT * FROM public.personal_plants WHERE farmer_id = $1 ORDER BY created_at DESC",
    [user.id]
  )
  return res.rows || []
}

export async function createPersonalPlant(data: {
  plantNickname: string
  species?: string
  potSizeInches?: number
  lightExposure?: string
  wateringFrequencyDays?: number
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  // Ensure user has at least one parent farm
  let farmId: string | null = null
  const farmRes = await query("SELECT id FROM public.farms WHERE farmer_id = $1 LIMIT 1", [user.id])
  if (farmRes.rows[0]) {
    farmId = farmRes.rows[0].id
  } else {
    const newFarm = await query(
      "INSERT INTO public.farms (farmer_id, name, total_area_acres) VALUES ($1, $2, 0.05) RETURNING id",
      [user.id, "Urban Balcony Garden"]
    )
    farmId = newFarm.rows[0].id
  }

  const res = await query(
    `INSERT INTO public.personal_plants (
       farm_id, farmer_id, plant_nickname, species, pot_size_inches, light_exposure, watering_frequency_days, last_watered_date, health_status
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE, 'thriving')
     RETURNING *`,
    [
      farmId,
      user.id,
      data.plantNickname.trim(),
      data.species || "Houseplant",
      data.potSizeInches || 6,
      data.lightExposure || "Bright Indirect",
      data.wateringFrequencyDays || 7,
    ]
  )

  try { revalidatePath("/dashboard/farms") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return res.rows[0]
}

export async function waterPersonalPlant(plantId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  const res = await query(
    `UPDATE public.personal_plants
     SET last_watered_date = CURRENT_DATE,
         health_status = 'thriving'
     WHERE id = $1 AND farmer_id = $2
     RETURNING *`,
    [plantId, user.id]
  )

  if (res.rowCount === 0) throw new Error("Plant not found or unauthorized")

  try { revalidatePath("/dashboard/farms") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return { success: true, plant: res.rows[0] }
}

export async function deletePersonalPlant(plantId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  await query("DELETE FROM public.personal_plants WHERE id = $1 AND farmer_id = $2", [plantId, user.id])

  try { revalidatePath("/dashboard/farms") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return { success: true }
}
