import { getCurrentUser } from '@/lib/auth'
import { query } from '@/lib/db'

export async function GET(_request: Request, context: { params: Promise<{ imageId: string }> }) {
  const user = await getCurrentUser()
  if (!user) return new Response('Unauthorized', { status: 401 })
  const { imageId } = await context.params
  const result = await query(
    'SELECT mime_type, image_data FROM public.daily_log_images WHERE id = $1 AND farmer_id = $2',
    [imageId, user.id]
  )
  if (!result.rowCount) return new Response('Not found', { status: 404 })
  const image = result.rows[0]
  return new Response(image.image_data, {
    headers: { 'Content-Type': image.mime_type, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' },
  })
}
