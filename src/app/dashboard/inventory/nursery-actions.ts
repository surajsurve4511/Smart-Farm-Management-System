"use server"

import { query } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { calculateVPD, type VpdResult } from "@/lib/vpd"

export async function getNurseryBatches() {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  const res = await query(
    "SELECT * FROM public.nursery_batches WHERE farmer_id = $1 ORDER BY created_at DESC",
    [user.id]
  )
  return res.rows || []
}

export async function createNurseryBatch(data: {
  batchCode: string
  cropVariety: string
  trayType?: string
  trayCount?: number
  sowingDate?: string
  stage?: string
  targetDispatchDate?: string
  germinationRatePercent?: number
  notes?: string
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  let farmId: string | null = null
  const farmRes = await query("SELECT id FROM public.farms WHERE farmer_id = $1 LIMIT 1", [user.id])
  if (farmRes.rows[0]) {
    farmId = farmRes.rows[0].id
  } else {
    const newFarm = await query(
      "INSERT INTO public.farms (farmer_id, name, total_area_acres) VALUES ($1, $2, 1.0) RETURNING id",
      [user.id, "Commercial Hi-Tech Nursery"]
    )
    farmId = newFarm.rows[0].id
  }

  const res = await query(
    `INSERT INTO public.nursery_batches (
       farm_id, farmer_id, batch_code, crop_variety, tray_type, tray_count,
       sowing_date, stage, target_dispatch_date, germination_rate_percent, notes
     ) VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::date, CURRENT_DATE), $8, $9::date, $10, $11)
     RETURNING *`,
    [
      farmId,
      user.id,
      data.batchCode.trim(),
      data.cropVariety.trim(),
      data.trayType || "104_cell",
      data.trayCount || 10,
      data.sowingDate || null,
      data.stage || "sowing",
      data.targetDispatchDate || null,
      data.germinationRatePercent || 92,
      data.notes || null,
    ]
  )

  try { revalidatePath("/dashboard/inventory") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return res.rows[0]
}

export async function advanceNurseryBatchStage(batchId: string, nextStage: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  const res = await query(
    `UPDATE public.nursery_batches
     SET stage = $1, updated_at = NOW()
     WHERE id = $2 AND farmer_id = $3
     RETURNING *`,
    [nextStage, batchId, user.id]
  )

  if (res.rowCount === 0) throw new Error("Batch not found or unauthorized")

  try { revalidatePath("/dashboard/inventory") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return { success: true, batch: res.rows[0] }
}

export async function deleteNurseryBatch(batchId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  await query("DELETE FROM public.nursery_batches WHERE id = $1 AND farmer_id = $2", [batchId, user.id])

  try { revalidatePath("/dashboard/inventory") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return { success: true }
}

export async function calculateVpdAction(airTempC: number, relativeHumidity: number, leafOffsetC = 2.0): Promise<VpdResult> {
  return calculateVPD(airTempC, relativeHumidity, leafOffsetC)
}
