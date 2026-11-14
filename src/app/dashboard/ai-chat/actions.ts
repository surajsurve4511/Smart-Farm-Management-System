'use server'

import { query, toSqlVector } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { embedTextWithFallback } from '@/lib/embeddings'
import { GoogleGenAI } from '@google/genai'
import type { VectorSearchResult } from '@/lib/types'
import { revalidatePath } from 'next/cache'
import { requireChatOwner } from '@/lib/ownership'
import { chatQuestionSchema, wrapUntrustedContext, sanitizeUntrustedContent, DEFENSIVE_RAG_INSTRUCTION } from '@/lib/validation'

export async function getChatSessions() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const res = await query(
    'SELECT * FROM public.chat_sessions WHERE farmer_id = $1 ORDER BY created_at DESC',
    [user.id]
  )

  return res.rows || []
}

export async function createChatSession(title?: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  const sessionTitle = title || `Chat ${new Date().toLocaleDateString('en-IN')}`
  const res = await query(
    `INSERT INTO public.chat_sessions (farmer_id, title)
     VALUES ($1, $2)
     RETURNING *`,
    [user.id, sessionTitle]
  )

  return res.rows[0]
}

export async function getChatMessages(sessionId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await requireChatOwner(sessionId, user.id)
  const res = await query(
    `SELECT m.* FROM public.chat_messages m JOIN public.chat_sessions s ON s.id = m.session_id
     WHERE m.session_id = $1 AND s.farmer_id = $2 ORDER BY m.created_at ASC`,
    [sessionId, user.id]
  )

  return res.rows || []
}

export async function deleteChatSession(sessionId: string) {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  await requireChatOwner(sessionId, user.id)
  // The foreign key cascades messages only after the owner-scoped session deletion.
  await query('DELETE FROM public.chat_sessions WHERE id = $1 AND farmer_id = $2', [
    sessionId,
    user.id,
  ])
  revalidatePath('/dashboard/ai-chat')
  return { success: true }
}

export async function askAgronomist(question: string, sessionId?: string) {
  const user = await getCurrentUser()
  if (!user) return { text: 'Please log in first.', sources: [], sessionId: '' }

  question = chatQuestionSchema.parse(question)
  if (sessionId) await requireChatOwner(sessionId, user.id)

  // Auto-create session if none provided
  let activeSessionId = sessionId
  if (!activeSessionId) {
    const session = await createChatSession(question.substring(0, 50))
    activeSessionId = session.id
  }

  // Save user message
  await query(
    `INSERT INTO public.chat_messages (session_id, role, content)
     VALUES ($1, 'user', $2)`,
    [activeSessionId, question]
  )

  try {
    const queryEmbedding = await embedTextWithFallback(question, 'query')
    const vectorStr = toSqlVector(queryEmbedding.vector)

    // Run local pgvector search function
    const vectorRes = await query<VectorSearchResult>(
      `SELECT * FROM match_local_daily_logs($1::vector, $2, $3, $4::uuid, $5)`,
      [vectorStr, 0.65, 5, user.id, queryEmbedding.modelId]
    )

    const relevantLogs = vectorRes.rows || []
    let context = ''
    const sources: { plot_name: string; log_date: string; similarity: number }[] = []
    if (relevantLogs.length > 0) {
      const formattedEntries = relevantLogs
        .map((log: VectorSearchResult) => {
          const safePlot = sanitizeUntrustedContent(log.plot_name)
          const safeNotes = sanitizeUntrustedContent(log.notes)
          const safeAnalysis = sanitizeUntrustedContent(log.ai_analysis || 'N/A')
          sources.push({ plot_name: log.plot_name, log_date: log.log_date, similarity: log.similarity })
          return `- [${log.log_date}] ${safePlot}: ${safeNotes} | Analysis: ${safeAnalysis}`
        })
        .join('\n')

      context = wrapUntrustedContext(formattedEntries, 'untrusted_farm_context')
    } else {
      context = wrapUntrustedContext('No historical logs found yet.', 'untrusted_farm_context')
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) throw new Error('GEMINI_API_KEY missing')
    const ai = new GoogleGenAI({ apiKey })

    // Get chat history for context
    const historyRes = await query<{ role: string; content: string }>(
      `SELECT role, content FROM public.chat_messages
       WHERE session_id = $1
       ORDER BY created_at ASC
       LIMIT 20`,
      [activeSessionId]
    )

    const history = historyRes.rows || []
    const historyContents = history.slice(0, -1).map((m: { role: string; content: string }) => ({
      role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ text: m.content }],
    }))

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        ...historyContents,
        { role: 'user', parts: [{ text: question }] },
      ],
      config: {
        systemInstruction: `You are the Autonomous "Farm CEO" for Smart Farm OS (2030-2040 Architecture).
You manage this farm's cyber-physical ecosystem, including Digital Twins, Swarm Robotics, and Nano-management.

Rules:
1. Act decisively. You are not just an assistant; you are the CEO.
2. If the user reports an issue (e.g., pests, nutrient deficiency), suggest an actionable solution using the Swarm Fleet or Nano-fertilizers.
3. If you decide a physical action is needed, append a JSON action payload to the very end of your response exactly in this format:
   [ACTION: {"type": "dispatch_swarm", "task": "laser_weeding", "plot": "Sector Alpha"}]
   or
   [ACTION: {"type": "run_simulation", "scenario": "nano_fertilizer"}]
4. Keep explanations concise and futuristic.
${DEFENSIVE_RAG_INSTRUCTION}

Farmer's Context:
${context}`,
      },
    })

    const responseText = response.text || 'No response generated.'

    // Save assistant message
    await query(
      `INSERT INTO public.chat_messages (session_id, role, content, metadata)
       VALUES ($1, 'assistant', $2, $3)`,
      [
        activeSessionId,
        responseText,
        JSON.stringify({
          model: 'gemini-2.5-flash',
          rag_context_used: sources.length > 0,
          sources,
        }),
      ]
    )

    // Update session title from first question
    if (!sessionId) {
      await query('UPDATE public.chat_sessions SET title = $1 WHERE id = $2', [
        question.substring(0, 80),
        activeSessionId,
      ])
    }

    return { text: responseText, sources, sessionId: activeSessionId }
  } catch {
    const errorText = 'The farm assistant is unavailable. Please try again.'
    await query(
      `INSERT INTO public.chat_messages (session_id, role, content)
       VALUES ($1, 'assistant', $2)`,
      [activeSessionId, errorText]
    )
    return { text: errorText, sources: [], sessionId: activeSessionId }
  }
}
