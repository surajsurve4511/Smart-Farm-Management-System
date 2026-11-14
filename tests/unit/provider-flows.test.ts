/** Deterministic market and simulation provider contracts. Codex, 2026-11-05. */
import { afterEach, expect, it, vi } from 'vitest'
const provider = vi.hoisted(()=>({generate:vi.fn()}))
vi.mock('@/lib/gemini',()=>({generateContent:provider.generate}))
vi.mock('../../src/lib/gemini',()=>({generateContent:provider.generate}))
import { fetchMandiPrices } from '../../src/app/dashboard/market/actions'
import { runDigitalTwinSimulation } from '../../src/lib/simulation/physics-engine'
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();vi.restoreAllMocks();provider.generate.mockReset()})
it('market filters encode user text and return supplied provider records',async()=>{
  vi.stubEnv('MARKET_PRICE_API_KEY','test')
  const fetcher=vi.fn().mockResolvedValue({ok:true,json:async()=>({records:[{commodity:'Rice',modal_price:'1000'}],total:1})})
  vi.stubGlobal('fetch',fetcher)
  expect(await fetchMandiPrices('Rice & Wheat','Tamil Nadu')).toMatchObject({records:[{commodity:'Rice',modal_price:'1000'}],total:1})
  const url=new URL(fetcher.mock.calls[0][0]);expect(url.searchParams.get('filters[commodity]')).toBe('Rice & Wheat')
})
it('market reports missing configuration without network access',async()=>{
  vi.stubEnv('MARKET_PRICE_API_KEY','');const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher)
  expect(await fetchMandiPrices()).toMatchObject({error:expect.stringContaining('not configured'),records:[]});expect(fetcher).not.toHaveBeenCalled()
})
it.each([401,429,500])('market reports HTTP %s failures',async status=>{
  vi.stubEnv('MARKET_PRICE_API_KEY','test');vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:false,status}))
  expect(await fetchMandiPrices()).toMatchObject({error:`Government API returned ${status}`,records:[]})
})
it('market handles network failure',async()=>{
  vi.stubEnv('MARKET_PRICE_API_KEY','test');vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error('offline')))
  expect(await fetchMandiPrices()).toEqual({error:'offline',records:[]})
})
const params={farmName:'Test',plotAreaAcres:1,currentCrop:'Wheat',cropStage:'vegetative',currentSoilMoisture:45,scenario:'drought' as const,daysToSimulate:3}
it('digital twin parses a supplied simulation response',async()=>{
  const days=[{day:1,healthScore:80,soilMoisture:40,biomassIndex:50,events:[]}]
  provider.generate.mockResolvedValue('```json\n'+JSON.stringify(days)+'\n```')
  expect(await runDigitalTwinSimulation({...params,daysToSimulate:1})).toEqual(days)
})
it('digital twin supplies its documented fallback after provider failure',async()=>{
  vi.spyOn(console,'error').mockImplementation(()=>{})
  provider.generate.mockRejectedValue(new Error('offline'))
  const days=await runDigitalTwinSimulation(params)
  expect(days).toHaveLength(3);expect(days.map(d=>d.day)).toEqual([1,2,3]);expect(days[2].soilMoisture).toBeLessThan(days[0].soilMoisture)
})
