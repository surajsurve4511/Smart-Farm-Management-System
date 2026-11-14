/** Ownership checks before reading related records or invoking AI. Codex, 2026-10-26. */
import { z } from 'zod'
import { query } from './db'

/** Fail closed for absent, malformed, or another farmer's session. */
export async function requireChatOwner(sessionId: string, userId: string): Promise<void> {
  if (!z.uuid().safeParse(sessionId).success) throw new Error('Chat session not found')
  const result = await query('SELECT id FROM public.chat_sessions WHERE id = $1 AND farmer_id = $2', [sessionId, userId])
  if (result.rowCount !== 1) throw new Error('Chat session not found')
}

/** A supplied plot must belong to the authenticated farmer before analysis or persistence. */
export async function requirePlotOwner(plotId: string, userId: string): Promise<void> {
  if (!z.uuid().safeParse(plotId).success) throw new Error('Plot not found')
  const result = await query('SELECT id FROM public.plots WHERE id = $1 AND farmer_id = $2', [plotId, userId])
  if (result.rowCount !== 1) throw new Error('Plot not found')
}
