/** Feature behavior against the real schema; only auth/AI/framework edges mocked. Codex, 2026-10-27. */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ user: vi.fn(), embed: vi.fn(), analysis: vi.fn(), specialist: vi.fn(), yield: vi.fn(), generate: vi.fn() }))
vi.mock('@/lib/auth', () => ({ getCurrentUser: mocks.user }))
vi.mock('@/lib/embeddings', () => ({ embedText: mocks.embed, embedTextWithFallback: mocks.embed, EMBEDDING_DIMENSIONS: 768, EMBEDDING_PROVIDER: 'ollama', EMBEDDING_MODEL: 'test', EMBEDDING_MODEL_ID: 'test-vector-v1' }))
vi.mock('@/lib/gemini', () => ({ analyzeImageWithAI: vi.fn(), generateDailyLogAnalysis: mocks.analysis, consultCropSpecialist: mocks.specialist, generateYieldPrediction: mocks.yield }))
vi.mock('@google/genai', () => ({ GoogleGenAI: class { models = { generateContent: mocks.generate } } }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
import { pool, query } from '../../src/lib/db'
import * as farms from '../../src/app/dashboard/farms/actions'
import * as inventory from '../../src/app/dashboard/inventory/actions'
import * as livestock from '../../src/app/dashboard/livestock/actions'
import * as journal from '../../src/app/dashboard/daily-log/actions'
import * as chat from '../../src/app/dashboard/ai-chat/actions'
import * as settings from '../../src/app/dashboard/settings/actions'
import { getDashboardData } from '../../src/app/dashboard/actions'
import { askCropSpecialist } from '../../src/app/dashboard/crop-guidance/actions'
import { getYieldPredictions } from '../../src/app/dashboard/yield/actions'
import { getSchemes } from '../../src/app/dashboard/schemes/actions'
const alice = '11111111-1111-4111-8111-111111111111', bob = '22222222-2222-4222-8222-222222222222'
const farmInput = { name: 'North Farm', total_area_acres: 4, soil_type: 'Loamy', water_source: 'Rainfed' }
const itemInput = { item_type: 'seed', item_name: 'Wheat Seeds', quantity: 5, unit: 'kg', purchase_price: 100, storage_location: 'Shed', expiry_date: '2030-01-01' }
const animalInput = { animal_type: 'cow', breed: 'Gir', count: 2, age_months: 24, health_status: 'healthy' as const, purchase_price: 30000, current_market_rate: 40000, milk_yield_liters_per_day: 8, notes: 'Test herd' }
const profileInput = { full_name: 'Updated Farmer', phone: '1234567890', village: 'Village', district: 'Pune', state: 'Maharashtra', land_holding_acres: 4, farming_type: 'organic' as const }
const logInput = { plotId: null as string | null, plotName: 'North Wheat', crop: 'Wheat', cropStage: 'vegetative', moisture: 60, weather: 'clear', temperature: 29, humidity: 50, rainfall: 0, pestObserved: true, diseaseObserved: false, activities: ['Irrigation'], notes: 'Owned field observation' }
async function makePlot() {
  const farm = await farms.createFarm(farmInput)
  const plot = await farms.createPlot({ farm_id: farm.id, name: 'North Wheat', area_acres: 2, current_crop: 'Wheat', crop_stage: 'vegetative', sowing_date: '2026-10-01' })
  return { farm, plot }
}
beforeAll(() => {
  if (!process.env.FARM_FEATURE_TEST_DATABASE?.startsWith('farm_features_test_') || process.env.PGDATABASE !== process.env.FARM_FEATURE_TEST_DATABASE) throw new Error('Disposable feature database required')
  vi.stubEnv('GEMINI_API_KEY', 'fake-test-key')
})
beforeEach(async () => {
  vi.resetAllMocks()
  await query('TRUNCATE users CASCADE')
  await query("INSERT INTO users(id,email,password_hash,full_name) VALUES($1,'alice@example.test','hash','Alice'),($2,'bob@example.test','hash','Bob')", [alice,bob])
  await query("INSERT INTO farmer_profiles(id,full_name,state) VALUES($1,'Alice','Maharashtra'),($2,'Bob','Punjab')", [alice,bob])
  mocks.user.mockResolvedValue({ id: alice })
  mocks.embed.mockResolvedValue({ vector: Array(768).fill(0.01), modelId: 'test-vector-v1', model: 'test', failures: [] })
  mocks.analysis.mockResolvedValue('Inspect the field and record moisture.')
  mocks.specialist.mockResolvedValue('Mock specialist advice.')
  mocks.generate.mockResolvedValue({ text: 'Mock farm advice.' })
  mocks.yield.mockResolvedValue(JSON.stringify({ predicted_yield_per_acre: 12, total_yield: 24, confidence: 'high', factors: ['Water'], revenue_range: '40000-50000', comparison: 'Typical' }))
})
afterAll(async () => { vi.unstubAllEnvs(); await pool.end() })

describe('Farm and plot lifecycle', () => {
  it('creates, reads, edits and deletes a farm and plot with persisted values', async () => {
    const { farm, plot } = await makePlot()
    await farms.updateFarm(farm.id, { name: 'Renamed Farm', total_area_acres: 5 })
    await farms.updatePlot(plot.id, { name: 'Renamed Plot', area_acres: 3, current_crop: 'Rice' })
    const [saved] = await farms.getFarms()
    expect(saved).toMatchObject({ id: farm.id, name: 'Renamed Farm', total_area_acres: '5' })
    expect(saved.plots[0]).toMatchObject({ name: 'Renamed Plot', current_crop: 'Rice', area_acres: '3' })
    await farms.deletePlot(plot.id)
    expect((await farms.getFarms())[0].plots).toEqual([])
    await farms.deleteFarm(farm.id)
    expect(await farms.getFarms()).toEqual([])
  })
  it('deleting a farm removes its plots', async () => {
    const { farm } = await makePlot(); await farms.deleteFarm(farm.id)
    expect(await journal.getPlots()).toEqual([])
  })
  it('another farmer cannot list, edit or delete farms/plots', async () => {
    const { farm, plot } = await makePlot(); mocks.user.mockResolvedValue({ id: bob })
    expect(await farms.getFarms()).toEqual([])
    await farms.updateFarm(farm.id, { name: 'Intrusion' }); await farms.updatePlot(plot.id, { name: 'Intrusion' })
    await farms.deletePlot(plot.id); await farms.deleteFarm(farm.id)
    mocks.user.mockResolvedValue({ id: alice })
    expect((await farms.getFarms())[0]).toMatchObject({ name: farmInput.name, plots: [expect.objectContaining({ name: 'North Wheat' })] })
  })
})

describe('Inventory and livestock', () => {
  it('persists inventory create/update/delete including zero quantity', async () => {
    await inventory.addItem(itemInput); const [item] = await inventory.getInventory()
    expect(item).toMatchObject({ item_name: itemInput.item_name, quantity: '5', purchase_price: '100' })
    await inventory.updateItem(item.id, { quantity: 0, item_name: 'Consumed seeds' })
    expect((await inventory.getInventory())[0]).toMatchObject({ quantity: '0', item_name: 'Consumed seeds' })
    await inventory.deleteItem(item.id); expect(await inventory.getInventory()).toEqual([])
  })
  it('persists livestock create/update/delete', async () => {
    await livestock.addLivestock(animalInput); const [animal] = await livestock.getLivestock()
    expect(animal).toMatchObject({ breed: 'Gir', count: 2 })
    await livestock.updateLivestock(animal.id, { health_status: 'under_treatment', count: 3 })
    expect((await livestock.getLivestock())[0]).toMatchObject({ health_status: 'under_treatment', count: 3 })
    await livestock.deleteLivestock(animal.id); expect(await livestock.getLivestock()).toEqual([])
  })
  it('isolates inventory and livestock between farmers', async () => {
    await inventory.addItem(itemInput); await livestock.addLivestock(animalInput)
    const [item] = await inventory.getInventory(), [animal] = await livestock.getLivestock()
    mocks.user.mockResolvedValue({ id: bob })
    expect(await inventory.getInventory()).toEqual([]); expect(await livestock.getLivestock()).toEqual([])
    await inventory.updateItem(item.id, { quantity: 999 }); await inventory.deleteItem(item.id)
    await livestock.updateLivestock(animal.id, { count: 999 }); await livestock.deleteLivestock(animal.id)
    mocks.user.mockResolvedValue({ id: alice })
    expect((await inventory.getInventory())[0].quantity).toBe('5'); expect((await livestock.getLivestock())[0].count).toBe(2)
  })
})

describe('Profile and dashboard', () => {
  it('saves the signed-in profile without changing another farmer', async () => {
    await settings.updateProfile(profileInput)
    expect(await settings.getProfile()).toMatchObject(profileInput)
    mocks.user.mockResolvedValue({ id: bob }); expect((await settings.getProfile()).full_name).toBe('Bob')
  })
  it('aggregates persisted farm, livestock, inventory and journal data', async () => {
    const { plot } = await makePlot(); await inventory.addItem(itemInput); await livestock.addLivestock(animalInput)
    await journal.submitDailyLog({ ...logInput, plotId: plot.id })
    const data = await getDashboardData()
    expect(data.kpis).toMatchObject({ farmCount: 1, plotCount: 1, totalArea: 2, totalAnimals: 2, livestockValue: 80000, dailyMilk: 16, inventoryItems: 1, inventoryValue: 500, alertCount: 1, activeCrops: 1, logCount: 1 })
    mocks.user.mockResolvedValue({ id: bob }); expect((await getDashboardData()).kpis.farmCount).toBe(0)
  })
  it('returns an empty dashboard and farm settings for a new user', async () => {
    expect((await getDashboardData()).kpis).toMatchObject({ farmCount: 0, plotCount: 0, totalAnimals: 0, inventoryValue: 0 })
    expect(await settings.getFarmsForSettings()).toEqual([])
  })
  it('reports local embedding failure explicitly', async () => {
    mocks.embed.mockRejectedValue(new Error('Ollama offline'))
    expect(await settings.getApiStatus()).toContainEqual(expect.objectContaining({ name: 'Local Ollama · test', status: 'error' }))
  })
})

describe('Journal and AI workflows (mocked provider)', () => {
  it('saves observations, analysis and versioned vectors and retrieves only owned logs', async () => {
    const { plot } = await makePlot()
    expect(await journal.submitDailyLog({ ...logInput, plotId: plot.id })).toMatchObject({ success: true })
    expect((await journal.getDailyLogs())[0]).toMatchObject({ notes: logInput.notes, pest_observed: true, ai_analysis: 'Inspect the field and record moisture.' })
    expect((await query('SELECT local_embedding_model FROM daily_logs')).rows[0].local_embedding_model).toBe('test-vector-v1')
    mocks.user.mockResolvedValue({ id: bob }); expect(await journal.getDailyLogs()).toEqual([]); expect(await journal.getPlots()).toEqual([])
  })
  it('creates a chat, retrieves owned journal context, persists turns and deletes history', async () => {
    const { plot } = await makePlot(); await journal.submitDailyLog({ ...logInput, plotId: plot.id })
    const answer = await chat.askAgronomist('What should I check?')
    expect(answer.text).toBe('Mock farm advice.'); expect(answer.sources).toHaveLength(1)
    expect((await chat.getChatMessages(answer.sessionId)).map(m => m.role)).toEqual(['user','assistant'])
    expect(mocks.generate.mock.calls[0][0].config.systemInstruction).toContain(logInput.notes)
    await chat.askAgronomist('And tomorrow?', answer.sessionId)
    expect(await chat.getChatMessages(answer.sessionId)).toHaveLength(4)
    expect(await chat.getChatSessions()).toHaveLength(1)
    await chat.deleteChatSession(answer.sessionId); expect(await chat.getChatSessions()).toEqual([])
  })
  it('persists an explicit chat error when embeddings are unavailable', async () => {
    mocks.embed.mockRejectedValue(new Error('offline'))
    const answer = await chat.askAgronomist('How is my farm?')
    expect(answer.text).toContain('unavailable')
    expect(await chat.getChatMessages(answer.sessionId)).toHaveLength(2)
    expect(mocks.generate).not.toHaveBeenCalled()
  })
  it('handles a generation outage without inventing a successful answer', async () => {
    mocks.generate.mockRejectedValue(new Error('provider down'))
    expect((await chat.askAgronomist('Help?')).text).toContain('unavailable')
  })
  it('passes only owned context and profile to the crop specialist', async () => {
    await journal.submitDailyLog(logInput)
    expect((await askCropSpecialist('Advice?', 'wheat')).text).toBe('Mock specialist advice.')
    expect(mocks.specialist.mock.calls[0][0]).toMatchObject({ farmerProfile: { state: 'Maharashtra' }, farmLogContext: expect.stringContaining(logInput.notes) })
    mocks.user.mockResolvedValue({ id: bob }); await askCropSpecialist('Advice?', 'wheat')
    expect(mocks.specialist.mock.calls[1][0].farmLogContext).toBe('')
  })
  it('rejects an unknown crop and reports provider failure', async () => {
    expect((await askCropSpecialist('Advice?', 'not-a-crop')).text).toBe('Crop not found.')
    mocks.specialist.mockRejectedValue(new Error('offline'))
    expect((await askCropSpecialist('Advice?', 'wheat')).text).toContain('AI Error')
  })
  it('parses yield output and includes only the matching plot history', async () => {
    const { plot } = await makePlot(); await journal.submitDailyLog({ ...logInput, plotId: plot.id })
    const [prediction] = await getYieldPredictions()
    expect(prediction).toMatchObject({ total_yield: 24, predicted_yield_per_acre: 12, confidence: 'high', log_count: 1 })
    expect(mocks.yield.mock.calls[0][0].historicalLogs).toContain(logInput.notes)
  })
  it('normalizes structured yield responses before returning them to the UI', async () => {
    await makePlot()
    mocks.yield.mockResolvedValue(JSON.stringify({
      predicted_yield_per_acre: 12,
      total_yield: 24,
      confidence: { level: 'high', notes: 'Strong history' },
      factors: [{ factor: 'Moisture', description: 'Adequate' }],
      revenue_range: { min_inr: 80000, max_inr: 120000, notes: 'Current prices' },
      comparison: { average_indian_yield_per_acre: 18, notes: 'Regional estimate' },
    }))
    const [prediction] = await getYieldPredictions()
    expect(prediction).toMatchObject({
      confidence: 'high',
      factors: ['Moisture: Adequate'],
      revenue_range: '₹80,000 – ₹1,20,000 · Current prices',
      comparison: 'Indian average: 18 qtl/acre · Regional estimate',
    })
  })
  it('does not call AI when the user has no plots', async () => {
    expect(await getYieldPredictions()).toEqual([]); expect(mocks.yield).not.toHaveBeenCalled()
  })
  it('reports low-confidence unavailable yield on provider outage', async () => {
    await makePlot(); mocks.yield.mockRejectedValue(new Error('offline'))
    expect((await getYieldPredictions())[0]).toMatchObject({ confidence: 'low', total_yield: 'N/A' })
  })
  it('handles malformed yield JSON without crashing', async () => {
    await makePlot(); mocks.yield.mockResolvedValue('not JSON')
    expect((await getYieldPredictions())[0].total_yield).toBe('N/A')
  })
})

it('filters schemes and applies stored eligibility criteria', async () => {
  const { rows: [scheme] } = await query("INSERT INTO schemes(title,description,scheme_type,category,is_active,eligibility_criteria) VALUES('Test scheme','Fixture','Central Scheme','test-category',true,$1) RETURNING id", [JSON.stringify({ states: ['Punjab'] })])
  try {
    const schemes = await getSchemes('test-category')
    expect(schemes).toHaveLength(1); expect(schemes[0].is_eligible).toBe(false)
    mocks.user.mockResolvedValue({ id: bob }); expect((await getSchemes('test-category'))[0].is_eligible).toBe(true)
  } finally { await query('DELETE FROM schemes WHERE id = $1', [scheme.id]) }
})

const protectedReads = [farms.getFarms, inventory.getInventory, livestock.getLivestock, journal.getPlots, journal.getDailyLogs, chat.getChatSessions, settings.getProfile, settings.getFarmsForSettings, settings.getApiStatus, getDashboardData, getYieldPredictions, getSchemes]
it.each(protectedReads)('rejects anonymous access: %s', async action => {
  mocks.user.mockResolvedValue(null); await expect(action()).rejects.toThrow('Not authenticated')
})
it('anonymous AI questions do not call providers', async () => {
  mocks.user.mockResolvedValue(null)
  expect((await chat.askAgronomist('Help')).text).toContain('log in')
  expect((await askCropSpecialist('Help','wheat')).text).toContain('log in')
  expect(mocks.embed).not.toHaveBeenCalled()
})

// Persona-specific operations added after the initial farm-management modules.
import * as plants from '../../src/app/dashboard/farms/plant-actions'
import * as beds from '../../src/app/dashboard/farms/bed-actions'
import * as nursery from '../../src/app/dashboard/inventory/nursery-actions'
import * as tankMix from '../../src/app/dashboard/daily-log/tank-mix-actions'
import { completeOnboardingAction, getOnboardingStateAction } from '../../src/app/onboarding/actions'

it.each(['personal_plants','homestead_garden','commercial_nursery','broadacre_crops','animal_husbandry','mixed_operations'] as const)('onboards %s with a persisted persona and parent farm', async persona => {
  expect(await completeOnboardingAction({ persona, operationName: 'Test Operation', initialSeed: { name: 'Initial record', detail: 'Test' } })).not.toHaveProperty('error')
  expect(await getOnboardingStateAction()).toMatchObject({ authenticated: true, onboardingCompleted: true, persona })
  expect(await farms.getFarms()).toHaveLength(1)
})
it('saves persona module preferences for the signed-in farmer', async () => {
  await settings.updatePersonaSettings({ persona: 'personal_plants', enabledModules: ['farms','daily-log'] })
  expect(await settings.getPersonaSettings()).toMatchObject({ activePersona: 'personal_plants', enabledModules: ['farms','daily-log'] })
  mocks.user.mockResolvedValue({ id: bob })
  expect((await settings.getPersonaSettings()).activePersona).toBe('broadacre_crops')
})
it('creates a personal plant, records watering, isolates ownership and deletes it', async () => {
  const plant = await plants.createPersonalPlant({ plantNickname: 'Kitchen Basil', wateringFrequencyDays: 3 })
  expect((await plants.getPersonalPlants())[0].plant_nickname).toBe('Kitchen Basil')
  await query("UPDATE personal_plants SET health_status='dry',last_watered_date='2020-01-01' WHERE id=$1",[plant.id])
  expect((await plants.waterPersonalPlant(plant.id)).plant.health_status).toBe('thriving')
  mocks.user.mockResolvedValue({ id: bob })
  expect(await plants.getPersonalPlants()).toEqual([])
  await expect(plants.waterPersonalPlant(plant.id)).rejects.toThrow('unauthorized')
  await plants.deletePersonalPlant(plant.id)
  mocks.user.mockResolvedValue({ id: alice }); expect(await plants.getPersonalPlants()).toHaveLength(1)
  await plants.deletePersonalPlant(plant.id); expect(await plants.getPersonalPlants()).toEqual([])
})
it('creates and deletes a garden bed with owned crops and dimensions', async () => {
  const bed = await beds.createHomesteadBed({ bedLabel:'Herbs',lengthFeet:8,widthFeet:4,primaryCrops:['Tomato','Basil'] })
  expect((await beds.getHomesteadBeds())[0]).toMatchObject({ bed_label:'Herbs',primary_crops:['Tomato','Basil'] })
  mocks.user.mockResolvedValue({ id:bob }); expect(await beds.getHomesteadBeds()).toEqual([])
  await beds.deleteHomesteadBed(bed.id)
  mocks.user.mockResolvedValue({ id:alice }); expect(await beds.getHomesteadBeds()).toHaveLength(1)
  await beds.deleteHomesteadBed(bed.id); expect(await beds.getHomesteadBeds()).toEqual([])
})
it('creates nursery batches, advances stages, rejects foreign changes and deletes', async () => {
  const batch = await nursery.createNurseryBatch({ batchCode:'B-TEST',cropVariety:'Tomato',trayCount:12 })
  await nursery.advanceNurseryBatchStage(batch.id,'hardening')
  expect((await nursery.getNurseryBatches())[0]).toMatchObject({ batch_code:'B-TEST',stage:'hardening',tray_count:12 })
  mocks.user.mockResolvedValue({ id:bob }); expect(await nursery.getNurseryBatches()).toEqual([])
  await expect(nursery.advanceNurseryBatchStage(batch.id,'dispatched')).rejects.toThrow('unauthorized')
  await nursery.deleteNurseryBatch(batch.id)
  mocks.user.mockResolvedValue({ id:alice }); expect(await nursery.getNurseryBatches()).toHaveLength(1)
  await nursery.deleteNurseryBatch(batch.id); expect(await nursery.getNurseryBatches()).toEqual([])
})
it('persists veterinary treatment and applies the supplied withdrawal interval', async () => {
  await livestock.addLivestock(animalInput); const [animal] = await livestock.getLivestock()
  const result = await livestock.logVeterinaryTreatment({ livestockId:animal.id,drugName:'Test prescription',dosage:'As prescribed',withdrawalPeriodDays:7,treatmentDate:'2026-11-01' })
  expect(result.success).toBe(true)
  expect((await livestock.getVeterinaryTreatments(animal.id))[0].withdrawal_period_days).toBe(7)
  expect((await livestock.getLivestock())[0].health_status).toBe('under_treatment')
  mocks.user.mockResolvedValue({ id:bob }); expect(await livestock.getVeterinaryTreatments()).toEqual([])
})
it('persists tank-mix audit results and acknowledgement under the owner', async () => {
  const result = await tankMix.auditTankMixAction([],true)
  expect((await tankMix.getTankMixAudits())[0]).toMatchObject({ is_compatible:result.isCompatible,statutory_acknowledged:true,chemicals_selected:[] })
  mocks.user.mockResolvedValue({ id:bob }); expect(await tankMix.getTankMixAudits()).toEqual([])
})
it.each([plants.getPersonalPlants,beds.getHomesteadBeds,nursery.getNurseryBatches,livestock.getVeterinaryTreatments,tankMix.getTankMixAudits,settings.getPersonaSettings])('protects persona reads: %s', async action => {
  mocks.user.mockResolvedValue(null); await expect(action()).rejects.toThrow('Not authenticated')
})
