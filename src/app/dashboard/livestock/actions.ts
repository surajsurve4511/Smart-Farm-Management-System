"use server"

import { z } from 'zod'
import { transaction } from '@/lib/transaction'
import { query } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { evaluateQuarantine, type QuarantineStatus } from "@/lib/veterinary"

export async function getLivestock() {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  const res = await query(
    `SELECT l.*,
            vt.drug_name as active_drug_name,
            vt.withdrawal_period_days as active_withdrawal_days,
            vt.treatment_date as active_treatment_date,
            vt.quarantine_until as active_quarantine_until
     FROM public.livestock l
     LEFT JOIN LATERAL (
       SELECT drug_name, withdrawal_period_days, treatment_date, quarantine_until
       FROM public.veterinary_treatments
       WHERE livestock_id = l.id
       ORDER BY treatment_date DESC, created_at DESC
       LIMIT 1
     ) vt ON true
     WHERE l.farmer_id = $1
     ORDER BY l.created_at DESC`,
    [user.id]
  )

  const rows = res.rows || []
  return rows.map((row: any) => {
    let quarantine: QuarantineStatus | null = null
    if (row.active_treatment_date && row.active_withdrawal_days) {
      quarantine = evaluateQuarantine(row.active_treatment_date, row.active_withdrawal_days)
    }

    const isQuarantined = quarantine?.isQuarantined ?? false

    return {
      ...row,
      is_quarantined: isQuarantined,
      quarantine_until: quarantine?.quarantineUntil || null,
      quarantine_info: quarantine,
      // Food safety enforcement: If under withdrawal quarantine, milk/meat is prohibited from commercial consumption
      consumable_yield: isQuarantined ? 0 : Number(row.milk_yield_liters_per_day) || 0,
      food_safety_status: isQuarantined
        ? "QUARANTINED - NON-CONSUMABLE (FSSAI Violation)"
        : "CERTIFIED CONSUMABLE",
    }
  })
}

export async function addLivestock(formData: {
  animal_type: string
  breed: string | null
  count: number
  age_months: number | null
  health_status: "healthy" | "sick" | "under_treatment"
  purchase_price: number | null
  current_market_rate: number | null
  milk_yield_liters_per_day: number | null
  notes: string | null
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  await query(
    `INSERT INTO public.livestock (
       farmer_id, animal_type, breed, count, age_months, health_status,
       purchase_price, current_market_rate, milk_yield_liters_per_day, notes
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      user.id,
      formData.animal_type,
      formData.breed,
      formData.count,
      formData.age_months,
      formData.health_status,
      formData.purchase_price,
      formData.current_market_rate,
      formData.milk_yield_liters_per_day,
      formData.notes,
    ]
  )

  try { revalidatePath("/dashboard/livestock") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return { success: true }
}

export async function logVeterinaryTreatment(data: {
  livestockId: string
  drugName: string
  drugType?: string
  dosage: string
  withdrawalPeriodDays: number
  treatmentDate?: string
  notes?: string
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  z.uuid().parse(data.livestockId)
  const withdrawalDays = z.number().int().min(0).max(3650).parse(data.withdrawalPeriodDays)
  if (data.treatmentDate) z.iso.date().parse(data.treatmentDate)
  const treatmentDate = data.treatmentDate || new Date().toISOString().split("T")[0]
  const quarantineDate = new Date(treatmentDate)
  quarantineDate.setDate(quarantineDate.getDate() + withdrawalDays)
  const quarantineUntil = quarantineDate.toISOString().split("T")[0]

  const treatment = await transaction(async client => {
    const owner = await client.query('SELECT id FROM livestock WHERE id = $1 AND farmer_id = $2 FOR UPDATE', [data.livestockId, user.id])
    if (!owner.rowCount) throw new Error('Livestock not found or unauthorized')
  // Insert treatment record
  const res = await client.query(
    `INSERT INTO public.veterinary_treatments (
       livestock_id, farmer_id, treatment_date, drug_name, drug_type,
       dosage, withdrawal_period_days, quarantine_until, status, notes
     ) VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8::date, 'active', $9)
     RETURNING *`,
    [
      data.livestockId,
      user.id,
      treatmentDate,
      data.drugName.trim(),
      data.drugType || "antibiotic",
      data.dosage.trim(),
      withdrawalDays,
      quarantineUntil,
      data.notes || null,
    ]
  )

  // Update livestock health status to under_treatment
  await client.query(
    "UPDATE public.livestock SET health_status = 'under_treatment', updated_at = NOW() WHERE id = $1 AND farmer_id = $2",
    [data.livestockId, user.id]
  )

    return res.rows[0]
  })

  try { revalidatePath("/dashboard/livestock") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return { success: true, treatment }
}

export async function getVeterinaryTreatments(livestockId?: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  let sql = "SELECT * FROM public.veterinary_treatments WHERE farmer_id = $1"
  const params: any[] = [user.id]

  if (livestockId) {
    sql += " AND livestock_id = $2"
    params.push(livestockId)
  }

  sql += " ORDER BY treatment_date DESC, created_at DESC"
  const res = await query(sql, params)
  return res.rows || []
}

export async function updateLivestock(id: string, formData: Record<string, any>) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  await query(
    `UPDATE public.livestock
     SET animal_type = COALESCE($1, animal_type),
         breed = COALESCE($2, breed),
         count = COALESCE($3, count),
         age_months = COALESCE($4, age_months),
         health_status = COALESCE($5, health_status),
         purchase_price = COALESCE($6, purchase_price),
         current_market_rate = COALESCE($7, current_market_rate),
         milk_yield_liters_per_day = COALESCE($8, milk_yield_liters_per_day),
         notes = COALESCE($9, notes),
         updated_at = NOW()
     WHERE id = $10 AND farmer_id = $11`,
    [
      formData.animal_type ?? null,
      formData.breed ?? null,
      formData.count ?? null,
      formData.age_months ?? null,
      formData.health_status ?? null,
      formData.purchase_price ?? null,
      formData.current_market_rate ?? null,
      formData.milk_yield_liters_per_day ?? null,
      formData.notes ?? null,
      id,
      user.id,
    ]
  )

  try { revalidatePath("/dashboard/livestock") } catch {}
  return { success: true }
}

export async function deleteLivestock(id: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  await query("DELETE FROM public.veterinary_treatments WHERE livestock_id = $1 AND farmer_id = $2", [id, user.id])
  await query("DELETE FROM public.livestock WHERE id = $1 AND farmer_id = $2", [id, user.id])

  try { revalidatePath("/dashboard/livestock") } catch {}
  try { revalidatePath("/dashboard") } catch {}
  return { success: true }
}
