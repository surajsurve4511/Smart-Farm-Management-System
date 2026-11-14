import { beforeEach, expect, it, vi } from 'vitest'
const { query, currentUser, embed, analysis } = vi.hoisted(() => ({ query: vi.fn(), currentUser: vi.fn(), embed: vi.fn(), analysis: vi.fn() }))
vi.mock('@/lib/db', () => ({ query, toSqlVector: vi.fn() }))
vi.mock('@/lib/auth', () => ({ getCurrentUser: currentUser }))
vi.mock('@/lib/embeddings', () => ({ embedText: embed, EMBEDDING_MODEL_ID: 'test-model' }))
vi.mock('@/lib/gemini', () => ({ embedText: embed, generateDailyLogAnalysis: analysis }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
import { getChatMessages, deleteChatSession, askAgronomist } from '../../src/app/dashboard/ai-chat/actions'
import { createPlot } from '../../src/app/dashboard/farms/actions'
import { submitDailyLog } from '../../src/app/dashboard/daily-log/actions'

const owner = '11111111-1111-4111-8111-111111111111'
const foreign = '22222222-2222-4222-8222-222222222222'
beforeEach(() => { vi.resetAllMocks(); currentUser.mockResolvedValue({ id: owner }); query.mockResolvedValue({ rows: [], rowCount: 0 }) })

it.each([getChatMessages, deleteChatSession])('rejects another farmer’s session before reading or deleting messages', async action => {
  await expect(action(foreign)).rejects.toThrow('Chat session not found')
  expect(query).toHaveBeenCalledTimes(1)
  expect(query.mock.calls[0][1]).toEqual([foreign, owner])
})
it('rejects writes to another farmer’s session before invoking AI', async () => {
  await expect(askAgronomist('How is my crop?', foreign)).rejects.toThrow('Chat session not found')
  expect(query).toHaveBeenCalledTimes(1)
  expect(embed).not.toHaveBeenCalled()
})
it('rejects malformed session IDs without querying the database', async () => {
  await expect(getChatMessages('invalid')).rejects.toThrow('Chat session not found')
  expect(query).not.toHaveBeenCalled()
})
it('returns only messages joined to the signed-in owner', async () => {
  query.mockResolvedValueOnce({ rows: [{ id: foreign }], rowCount: 1 }).mockResolvedValueOnce({ rows: [{ content: 'Owned message' }], rowCount: 1 })
  expect(await getChatMessages(foreign)).toEqual([{ content: 'Owned message' }])
  expect(query.mock.calls[1][0]).toContain('s.farmer_id = $2')
  expect(query.mock.calls[1][1]).toEqual([foreign, owner])
})
it('deletes the owned parent session and relies on its cascade', async () => {
  query.mockResolvedValue({ rows: [{ id: foreign }], rowCount: 1 })
  await expect(deleteChatSession(foreign)).resolves.toEqual({ success: true })
  expect(query.mock.calls[1]).toEqual(['DELETE FROM public.chat_sessions WHERE id = $1 AND farmer_id = $2', [foreign, owner]])
  expect(query.mock.calls.some(([sql]) => sql.includes('DELETE FROM public.chat_messages'))).toBe(false)
})
it('does not attach a plot to a foreign farm', async () => {
  await expect(createPlot({ farm_id: foreign, name: 'Plot', area_acres: 1, current_crop: null, crop_stage: null, sowing_date: null })).rejects.toThrow('Farm not found')
  expect(query.mock.calls[0][0]).toContain('FROM public.farms')
  expect(query.mock.calls[0][0]).toContain('farmer_id = $2')
  expect(query.mock.calls[0][1].slice(0, 2)).toEqual([foreign, owner])
})
it('rejects invalid plot area before insertion', async () => {
  await expect(createPlot({ farm_id: foreign, name: 'Plot', area_acres: -1, current_crop: null, crop_stage: null, sowing_date: null })).rejects.toThrow()
  expect(query).not.toHaveBeenCalled()
})
it('refuses a daily log for another farmer’s plot before analysis', async () => {
  await expect(submitDailyLog({ plotId: foreign, plotName: 'Foreign', crop: null, cropStage: null, moisture: null, weather: 'clear', temperature: null, humidity: null, rainfall: null, pestObserved: false, diseaseObserved: false, activities: [], notes: '' })).rejects.toThrow('Plot not found')
  expect(analysis).not.toHaveBeenCalled()
})
it('rejects anonymous access', async () => {
  currentUser.mockResolvedValue(null)
  await expect(getChatMessages(foreign)).rejects.toThrow('Not authenticated')
  expect(query).not.toHaveBeenCalled()
})
