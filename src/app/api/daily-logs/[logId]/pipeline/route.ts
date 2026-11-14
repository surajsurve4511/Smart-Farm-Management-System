import { getCurrentUser } from '@/lib/auth'
import { query } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(_request: Request, context: { params: Promise<{ logId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  const { logId } = await context.params
  const owner = await query('SELECT id FROM public.daily_logs WHERE id = $1 AND farmer_id = $2', [logId, user.id])
  if (!owner.rowCount) return Response.json({ error: 'Not found' }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
  const [events, record] = await Promise.all([
    query(`SELECT id, stage, status, message, model, created_at FROM public.daily_log_pipeline_events WHERE log_id = $1 AND farmer_id = $2 ORDER BY id`, [logId, user.id]),
    query(`SELECT id, pipeline_status, ai_analysis, image_descriptions, local_embedding_model,
      vector_dims(local_embedding) AS embedding_dimensions, left(local_embedding::text, 150) AS embedding_preview
      FROM public.daily_logs WHERE id = $1 AND farmer_id = $2`, [logId, user.id]),
  ])
  return Response.json({ events: events.rows, ...record.rows[0] }, { headers: { 'Cache-Control': 'no-store' } })
}
