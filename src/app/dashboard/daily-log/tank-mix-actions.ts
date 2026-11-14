"use server"

import { query } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { evaluateTankMix, type TankMixEvaluation } from "@/lib/tank-mix"

export async function auditTankMixAction(
  chemicalIds: string[],
  statutoryAcknowledged = false
): Promise<TankMixEvaluation> {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  const evalResult = evaluateTankMix(chemicalIds)

  const warningSummary = evalResult.conflicts.map(c => `[${c.severity.toUpperCase()}] ${c.title}: ${c.rationale}`).join(" | ")

  await query(
    `INSERT INTO public.chemical_tank_mix_audits (
       farmer_id, chemicals_selected, is_compatible, severity, phytotoxicity_warning, statutory_acknowledged
     ) VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      user.id,
      chemicalIds,
      evalResult.isCompatible,
      evalResult.severity,
      warningSummary || null,
      statutoryAcknowledged,
    ]
  )

  try { revalidatePath("/dashboard/daily-log") } catch {}
  return evalResult
}

export async function getTankMixAudits() {
  const user = await getCurrentUser()
  if (!user) throw new Error("Not authenticated")

  const res = await query(
    "SELECT * FROM public.chemical_tank_mix_audits WHERE farmer_id = $1 ORDER BY created_at DESC LIMIT 10",
    [user.id]
  )
  return res.rows || []
}
