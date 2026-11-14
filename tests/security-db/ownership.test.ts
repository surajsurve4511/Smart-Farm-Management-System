/** Exercise real SQL against a disposable test database, never the application database. */
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
const auth = vi.hoisted(() => ({ user: vi.fn(), token: vi.fn(), cookie: vi.fn(), embed: vi.fn() }))
vi.mock('@/lib/auth', () => ({ getCurrentUser: auth.user, hashPassword: vi.fn(async () => 'test-hash'), createSessionToken: auth.token, setAuthCookie: auth.cookie, clearAuthCookie: vi.fn(), verifyPassword: vi.fn() }))
vi.mock('@/lib/embeddings', () => ({ embedText: auth.embed, EMBEDDING_MODEL_ID: 'test-model' }))
vi.mock('@/lib/gemini', () => ({ embedText: auth.embed }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
import { pool, query } from '../../src/lib/db'
import { getChatMessages, deleteChatSession, askAgronomist } from '../../src/app/dashboard/ai-chat/actions'
import { createPlot } from '../../src/app/dashboard/farms/actions'
import { signupAction } from '../../src/app/(auth)/actions'

const alice = '11111111-1111-4111-8111-111111111111'
const bob = '22222222-2222-4222-8222-222222222222'
const session = '33333333-3333-4333-8333-333333333333'
const farm = '44444444-4444-4444-8444-444444444444'
beforeAll(async () => {
  if (!process.env.FARM_SECURITY_TEST_DATABASE?.startsWith('farm_security_test_') || process.env.PGDATABASE !== process.env.FARM_SECURITY_TEST_DATABASE) throw new Error('Disposable database required')
  await query(`
    CREATE TABLE IF NOT EXISTS users (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, full_name TEXT NOT NULL, role TEXT DEFAULT 'farmer');
    CREATE TABLE IF NOT EXISTS farmer_profiles (id UUID PRIMARY KEY REFERENCES users(id), full_name TEXT NOT NULL, state TEXT, district TEXT CHECK (district <> 'force-profile-failure'), village TEXT, land_holding_acres NUMERIC, farming_type TEXT);
    CREATE TABLE IF NOT EXISTS chat_sessions (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), farmer_id UUID REFERENCES users(id), title TEXT, created_at TIMESTAMPTZ DEFAULT now());
    CREATE TABLE IF NOT EXISTS chat_messages (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), session_id UUID REFERENCES chat_sessions(id) ON DELETE CASCADE, role TEXT, content TEXT, created_at TIMESTAMPTZ DEFAULT now());
    CREATE TABLE IF NOT EXISTS farms (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), farmer_id UUID REFERENCES users(id), name TEXT, total_area_acres NUMERIC);
    CREATE TABLE IF NOT EXISTS plots (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), farm_id UUID REFERENCES farms(id), farmer_id UUID REFERENCES users(id), name TEXT, area_acres NUMERIC, current_crop TEXT, crop_stage TEXT, sowing_date DATE);
  `)
})
beforeEach(async () => {
  vi.clearAllMocks()
  await query('TRUNCATE users CASCADE')
  await query("INSERT INTO users (id,email,password_hash,full_name) VALUES ($1,'alice@example.com','hash','Alice'),($2,'bob@example.com','hash','Bob')", [alice, bob])
  await query('INSERT INTO chat_sessions (id,farmer_id,title) VALUES ($1,$2,$3)', [session, bob, 'Private'])
  await query("INSERT INTO chat_messages (session_id,role,content) VALUES ($1,'user','Bob private note')", [session])
  await query('INSERT INTO farms (id,farmer_id) VALUES ($1,$2)', [farm, bob])
  auth.user.mockResolvedValue({ id: alice })
  auth.token.mockResolvedValue('test-token')
})
afterAll(async () => { await pool.end() })
it('a second farmer cannot read, delete, or append to the owner’s chat', async () => {
  await expect(getChatMessages(session)).rejects.toThrow('Chat session not found')
  await expect(deleteChatSession(session)).rejects.toThrow('Chat session not found')
  await expect(askAgronomist('Injected message', session)).rejects.toThrow('Chat session not found')
  expect((await query('SELECT content FROM chat_messages')).rows).toEqual([{ content: 'Bob private note' }])
  expect(auth.embed).not.toHaveBeenCalled()
})
it('the owner can read and delete their chat with cascading messages', async () => {
  auth.user.mockResolvedValue({ id: bob })
  expect((await getChatMessages(session))[0].content).toBe('Bob private note')
  await deleteChatSession(session)
  expect((await query('SELECT * FROM chat_messages')).rowCount).toBe(0)
  expect((await query('SELECT * FROM chat_sessions')).rowCount).toBe(0)
})
it('plot insertion requires the farm owner in the SQL statement', async () => {
  const plot = { farm_id: farm, name: 'New field', area_acres: 2, current_crop: 'Wheat', crop_stage: 'sowing', sowing_date: '2026-10-26' }
  await expect(createPlot(plot)).rejects.toThrow('Farm not found')
  expect((await query('SELECT * FROM plots')).rowCount).toBe(0)
  auth.user.mockResolvedValue({ id: bob })
  const created = await createPlot(plot)
  expect(created.farmer_id).toBe(bob)
  expect(created.farm_id).toBe(farm)
})
it('a profile constraint failure rolls back the newly inserted account', async () => {
  const result = await signupAction({ fullName: 'New farmer', email: 'new@example.com', password: 'test-password', district: 'force-profile-failure' })
  expect(result).toHaveProperty('error')
  expect((await query('SELECT id FROM users WHERE email = $1', ['new@example.com'])).rowCount).toBe(0)
  expect((await query('SELECT id FROM farmer_profiles')).rowCount).toBe(0)
  expect(auth.cookie).not.toHaveBeenCalled()
})
it('registration commits both records and handles duplicate registration', async () => {
  const form = { fullName: 'New farmer', email: 'new@example.com', password: 'test-password', landHolding: '2.5' }
  expect(await signupAction(form)).toEqual({ success: true })
  expect((await query('SELECT u.email,p.land_holding_acres FROM users u JOIN farmer_profiles p ON p.id=u.id')).rows).toEqual([{ email: 'new@example.com', land_holding_acres: '2.5' }])
  expect(await signupAction(form)).toEqual({ error: 'An account with this email already exists' })
})
