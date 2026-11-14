/** Required production behaviors; failures are real blockers, never expected passes. Codex, 2026-11-05. */
import { beforeAll,beforeEach,afterAll,expect,it,vi } from 'vitest'
const mocks=vi.hoisted(()=>({user:vi.fn(),analysis:vi.fn(),embed:vi.fn()}))
vi.mock('@/lib/auth',()=>({getCurrentUser:mocks.user}))
vi.mock('@/lib/gemini',()=>({generateDailyLogAnalysis:mocks.analysis}))
vi.mock('@/lib/embeddings',()=>({embedText:mocks.embed,embedTextWithFallback:mocks.embed,EMBEDDING_DIMENSIONS:768,EMBEDDING_PROVIDER:'ollama',EMBEDDING_MODEL:'test',EMBEDDING_MODEL_ID:'test-v1'}))
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}))
import { pool,query } from '../../src/lib/db'
import { submitDailyLog,getDailyLogs } from '../../src/app/dashboard/daily-log/actions'
import { addItem,updateItem,getInventory } from '../../src/app/dashboard/inventory/actions'
import { addLivestock,getLivestock,logVeterinaryTreatment } from '../../src/app/dashboard/livestock/actions'
import { getSchemes } from '../../src/app/dashboard/schemes/actions'
const alice='11111111-1111-4111-8111-111111111111',bob='22222222-2222-4222-8222-222222222222'
beforeAll(()=>{if(!process.env.FARM_FEATURE_TEST_DATABASE?.startsWith('farm_features_test_')||process.env.PGDATABASE!==process.env.FARM_FEATURE_TEST_DATABASE)throw new Error('Disposable database required')})
beforeEach(async()=>{
  vi.resetAllMocks();await query('TRUNCATE users CASCADE')
  await query("INSERT INTO users(id,email,password_hash,full_name) VALUES($1,'alice@example.test','hash','Alice'),($2,'bob@example.test','hash','Bob')",[alice,bob])
  await query("INSERT INTO farmer_profiles(id,full_name,state) VALUES($1,'Alice','Maharashtra'),($2,'Bob','Punjab')",[alice,bob])
  mocks.user.mockResolvedValue({id:alice});mocks.embed.mockResolvedValue({vector:Array(768).fill(0.01),modelId:'test-v1',model:'test',failures:[]});mocks.analysis.mockResolvedValue('Test advice')
})
afterAll(async()=>{await pool.end()})
it('READY-JOURNAL: observations persist even if the AI provider is offline',async()=>{
  vi.stubEnv('VERCEL','1')
  mocks.analysis.mockRejectedValue(new Error('Provider unavailable'))
  try {
    const result=await submitDailyLog({plotId:null,plotName:'General farm',crop:null,cropStage:null,moisture:50,weather:'clear',temperature:25,humidity:50,rainfall:0,pestObserved:false,diseaseObserved:false,activities:[],notes:'Must survive an AI outage'})
    expect(result).toMatchObject({success:true,analysisStatus:'unavailable',searchReady:false})
    expect((await getDailyLogs()).map(log=>log.notes)).toContain('Must survive an AI outage')
  } finally { vi.unstubAllEnvs() }
})
it('READY-INVENTORY: negative quantities are rejected before persistence',async()=>{
  await expect(addItem({item_type:'seed',item_name:'Invalid stock',quantity:-5,unit:'kg',purchase_price:10,storage_location:null,expiry_date:null})).rejects.toThrow()
  expect(await getInventory()).toEqual([])
})
it('READY-CLEAR: nullable inventory expiry can be explicitly cleared',async()=>{
  await addItem({item_type:'seed',item_name:'Stock',quantity:1,unit:'kg',purchase_price:10,storage_location:null,expiry_date:'2030-01-01'})
  const [item]=await getInventory();await updateItem(item.id,{expiry_date:null})
  expect((await getInventory())[0].expiry_date).toBeNull()
})
it('READY-VET-OWNER: treatment cannot be attached to another farmer’s animal',async()=>{
  await addLivestock({animal_type:'cow',breed:'Gir',count:1,age_months:12,health_status:'healthy',purchase_price:1,current_market_rate:1,milk_yield_liters_per_day:1,notes:null})
  const [animal]=await getLivestock();mocks.user.mockResolvedValue({id:bob})
  await expect(logVeterinaryTreatment({livestockId:animal.id,drugName:'Test',dosage:'Test',withdrawalPeriodDays:3})).rejects.toThrow()
  expect((await query('SELECT id FROM veterinary_treatments')).rowCount).toBe(0)
})
it('READY-SCHEMES: an empty category filter does not create new global scheme rows',async()=>{
  const before=Number((await query('SELECT count(*) FROM schemes')).rows[0].count)
  expect(await getSchemes('nonexistent-category')).toEqual([])
  expect(Number((await query('SELECT count(*) FROM schemes')).rows[0].count)).toBe(before)
})
it('READY-EMBEDDING-OUTAGE: journal and analysis survive a local embedding outage',async()=>{
  mocks.embed.mockRejectedValue(new Error('Ollama unavailable'))
  const result=await submitDailyLog({plotId:null,plotName:'General farm',crop:null,cropStage:null,moisture:50,weather:'clear',temperature:25,humidity:50,rainfall:0,pestObserved:false,diseaseObserved:false,activities:[],notes:'Must survive embedding outage'})
  expect(result).toMatchObject({success:true,analysisStatus:'complete',searchReady:false})
  expect((await getDailyLogs())[0]).toMatchObject({notes:'Must survive embedding outage',ai_analysis:'Test advice'})
})
it('READY-VET-ATOMIC: a livestock update failure rolls back the treatment insert',async()=>{
  await addLivestock({animal_type:'cow',breed:'Gir',count:1,age_months:12,health_status:'healthy',purchase_price:1,current_market_rate:1,milk_yield_liters_per_day:1,notes:null})
  const [animal]=await getLivestock()
  await query("ALTER TABLE livestock ADD CONSTRAINT fixture_reject_treatment CHECK (health_status <> 'under_treatment')")
  try {
    await expect(logVeterinaryTreatment({livestockId:animal.id,drugName:'Test',dosage:'Test',withdrawalPeriodDays:3})).rejects.toThrow()
    expect((await query('SELECT id FROM veterinary_treatments')).rowCount).toBe(0)
    expect((await getLivestock())[0].health_status).toBe('healthy')
  } finally {await query('ALTER TABLE livestock DROP CONSTRAINT fixture_reject_treatment')}
})
