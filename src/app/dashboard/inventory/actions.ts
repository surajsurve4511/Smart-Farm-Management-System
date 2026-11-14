'use server'

import { z } from 'zod'
import { query } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { revalidatePath } from 'next/cache'


const itemSchema = z.object({
  item_type: z.string().trim().min(1).max(100),
  item_name: z.string().trim().min(1).max(200),
  quantity: z.number().finite().nonnegative().nullable(),
  unit: z.string().trim().max(100).nullable(),
  purchase_price: z.number().finite().nonnegative().nullable(),
  storage_location: z.string().trim().max(200).nullable(),
  expiry_date: z.union([z.iso.date(), z.literal('')]).nullable(),
})

export async function getInventory() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const res = await query(
    'SELECT * FROM public.inventory WHERE farmer_id = $1 ORDER BY created_at DESC',
    [user.id]
  )

  return res.rows || []
}

export async function addItem(formData: {
  item_type: string
  item_name: string
  quantity: number | null
  unit: string | null
  purchase_price: number | null
  storage_location: string | null
  expiry_date: string | null
}) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  formData = itemSchema.parse(formData)

  await query(
    `INSERT INTO public.inventory (
       farmer_id, item_type, item_name, quantity, unit, purchase_price, storage_location, expiry_date
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      user.id,
      formData.item_type,
      formData.item_name,
      formData.quantity,
      formData.unit,
      formData.purchase_price,
      formData.storage_location,
      formData.expiry_date || null,
    ]
  )

  revalidatePath('/dashboard/inventory')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function updateItem(id: string, formData: Partial<z.infer<typeof itemSchema>>) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')
  z.uuid().parse(id)
  formData = itemSchema.partial().parse(formData)

  await query(
    `UPDATE public.inventory
     SET item_type = COALESCE($1, item_type),
         item_name = COALESCE($2, item_name),
         quantity = COALESCE($3, quantity),
         unit = COALESCE($4, unit),
         purchase_price = COALESCE($5, purchase_price),
         storage_location = COALESCE($6, storage_location),
         expiry_date = CASE WHEN $10::boolean THEN $7::date ELSE expiry_date END
     WHERE id = $8 AND farmer_id = $9`,
    [
      formData.item_type ?? null,
      formData.item_name ?? null,
      formData.quantity ?? null,
      formData.unit ?? null,
      formData.purchase_price ?? null,
      formData.storage_location ?? null,
      formData.expiry_date || null,
      id,
      user.id,
      Object.hasOwn(formData, 'expiry_date'),
    ]
  )

  revalidatePath('/dashboard/inventory')
  return { success: true }
}

export async function deleteItem(id: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await query('DELETE FROM public.inventory WHERE id = $1 AND farmer_id = $2', [id, user.id])

  revalidatePath('/dashboard/inventory')
  revalidatePath('/dashboard')
  return { success: true }
}
