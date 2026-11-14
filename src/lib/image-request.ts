/** Size-bounded JSON image decoding before external analysis. Codex, 2026-10-26. */
import { z } from 'zod'

export const MAX_IMAGE_REQUEST_BYTES = 4 * 1024 * 1024
export class ImageRequestError extends Error {
  constructor(message: string, public status: number) { super(message) }
}
const imageSchema = z.object({ image: z.string().min(4).max(MAX_IMAGE_REQUEST_BYTES).regex(/^[A-Za-z0-9+/]+={0,2}$/) })

/** Count actual streamed bytes, including requests without a truthful Content-Length. */
async function readBody(request: Request): Promise<string> {
  if (Number(request.headers.get('content-length')) > MAX_IMAGE_REQUEST_BYTES) throw new ImageRequestError('Image is too large', 413)
  const reader = request.body?.getReader()
  if (!reader) throw new ImageRequestError('Image required', 400)
  const decoder = new TextDecoder()
  let total = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_IMAGE_REQUEST_BYTES) {
        await reader.cancel()
        throw new ImageRequestError('Image is too large', 413)
      }
      text += decoder.decode(value, { stream: true })
    }
    return text + decoder.decode()
  } finally { reader.releaseLock() }
}

/** Accept same-origin JSON containing a base64 JPEG, with a four MiB request cap. */
export async function readImageRequest(request: Request): Promise<string> {
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) throw new ImageRequestError('Request origin is not allowed', 403)
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') throw new ImageRequestError('JSON required', 415)
  const raw = await readBody(request)
  let input: unknown
  try { input = JSON.parse(raw) } catch { throw new ImageRequestError('Invalid JSON', 400) }
  const parsed = imageSchema.safeParse(input)
  if (!parsed.success) throw new ImageRequestError('A base64 JPEG image is required', 400)
  const bytes = Buffer.from(parsed.data.image, 'base64')
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff || bytes.toString('base64') !== parsed.data.image) {
    throw new ImageRequestError('A base64 JPEG image is required', 400)
  }
  return parsed.data.image
}
