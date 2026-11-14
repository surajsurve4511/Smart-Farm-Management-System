'use server'

import { embedTextWithFallback } from '@/lib/embeddings'
import { query, toSqlVector } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { consultCropSpecialist } from '@/lib/gemini'
import { getCropBySlug } from '@/lib/cropData'
import type { VectorSearchResult } from '@/lib/types'
import { wrapUntrustedContext, sanitizeUntrustedContent } from '@/lib/validation'

/**
 * Ask the crop specialist consultant a question
 * RAG pipeline: embed → vector search crop research + farmer logs → Gemini specialist
 */
export async function askCropSpecialist(question: string, cropSlug: string) {
  const user = await getCurrentUser()
  if (!user) return { text: 'Please log in first.', ragSourceCount: 0 }

  const crop = getCropBySlug(cropSlug)
  if (!crop) return { text: 'Crop not found.', ragSourceCount: 0 }

  try {
    // 1. Embed the question
    const queryEmbedding = await embedTextWithFallback(question, 'query')
    const vectorStr = toSqlVector(queryEmbedding.vector)

    // 2. Search farmer's own daily logs for personal context using pgvector
    let farmLogContext = ''
    try {
      const relevantLogsRes = await query<VectorSearchResult>(
        'SELECT * FROM match_local_daily_logs($1::vector, $2, $3, $4::uuid, $5)',
        [vectorStr, 0.6, 3, user.id, queryEmbedding.modelId]
      )
      const relevantLogs = relevantLogsRes.rows || []
      if (relevantLogs.length > 0) {
        const rawLogText = relevantLogs
          .map(
            (log: VectorSearchResult) =>
              `[${log.log_date}] ${sanitizeUntrustedContent(log.plot_name)}: ${sanitizeUntrustedContent(log.notes)} | Analysis: ${sanitizeUntrustedContent(log.ai_analysis || 'N/A')}`
          )
          .join('\n')
        farmLogContext = wrapUntrustedContext(rawLogText, 'untrusted_farm_context')
      }
    } catch {
      // No logs yet — fine
    }

    // 3. Get farmer profile for personalization
    const profileRes = await query(
      'SELECT state, district, farming_type FROM public.farmer_profiles WHERE id = $1',
      [user.id]
    )
    const profile = profileRes.rows[0]

    // 4. Call the specialist consultant
    const response = await consultCropSpecialist({
      question,
      cropName: crop.name,
      specialistPersona: crop.specialistPersona,
      researchContext: crop.researchContext,
      farmerProfile: {
        state: profile?.state || 'Not specified',
        district: profile?.district || undefined,
        farmingType: profile?.farming_type || undefined,
      },
      ragContext: '',
      farmLogContext,
    })

    return { text: response, ragSourceCount: farmLogContext ? 1 : 0 }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return { text: 'AI Error: ' + message, ragSourceCount: 0 }
  }
}
