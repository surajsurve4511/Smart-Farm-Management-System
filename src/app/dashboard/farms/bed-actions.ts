"use server"

import { query } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { evaluateBedCompanions, type CompanionReport } from "@/lib/companion-matrix"

export async function getHomesteadBeds() {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  const res = await query(
    "SELECT * FROM public.homestead_beds WHERE farmer_id = $1 ORDER BY created_at DESC",
    [user.id]
  )
  return res.rows || []
}

export async function createHomesteadBed(data: {
  bedLabel: string
  lengthFeet?: number
  widthFeet?: number
  soilMix?: string
  primaryCrops?: string[]
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  let farmId: string | null = null
  const farmRes = await query("SELECT id FROM public.farms WHERE farmer_id = $1 LIMIT 1", [user.id])
  if (farmRes.rows[0]) {
    farmId = farmRes.rows[0].id
  } else {
    const newFarm = await query(
      "INSERT INTO public.farms (farmer_id, name, total_area_acres) VALUES ($1, $2, 0.25) RETURNING id",
      [user.id, "Homestead Permaculture Garden"]
    )
    farmId = newFarm.rows[0].id
  }

  const res = await query(
    `INSERT INTO public.homestead_beds (
       farm_id, farmer_id, bed_label, length_feet, width_feet, soil_mix, primary_crops
     ) VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      farmId,
      user.id,
      data.bedLabel.trim(),
      data.lengthFeet || 8,
      data.widthFeet || 4,
      data.soilMix || "Living compost + vermicompost blend",
      data.primaryCrops || ["Tomato", "Basil"],
    ]
  )

  try { revalidatePath("/dashboard/farms") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return res.rows[0]
}

export async function deleteHomesteadBed(bedId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  await query("DELETE FROM public.homestead_beds WHERE id = $1 AND farmer_id = $2", [bedId, user.id])

  try { revalidatePath("/dashboard/farms") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return { success: true }
}

export async function evaluateBedCompatibilityAction(crops: string[]): Promise<CompanionReport> {
  return evaluateBedCompanions(crops)
}
