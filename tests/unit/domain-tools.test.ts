/** Domain software behavior; does not certify medical/agronomic recommendations. Codex, 2026-11-05. */
import { afterEach, expect, it, vi } from 'vitest'
import { calculateVPD } from '../../src/lib/vpd'
import { evaluateBedCompanions } from '../../src/lib/companion-matrix'
import { evaluateQuarantine } from '../../src/lib/veterinary'
import { COMMON_SPRAY_CHEMICALS, evaluateTankMix } from '../../src/lib/tank-mix'
afterEach(()=>vi.useRealTimers())
it('VPD follows the reference zero-offset calculation and saturation boundary',()=>{
  expect(calculateVPD(25,50,0).vpdKpa).toBeCloseTo(1.58,2)
  expect(calculateVPD(25,100,0).vpdKpa).toBe(0)
  expect(calculateVPD(25,150,0).vpdKpa).toBe(0)
})
it('companion selection finds configured compatible and antagonistic pairs',()=>{
  expect(evaluateBedCompanions(['Tomato','Basil']).synergies.length).toBeGreaterThan(0)
  expect(evaluateBedCompanions(['Tomato','Potato']).antagonisms.length).toBeGreaterThan(0)
  expect(evaluateBedCompanions([]).antagonisms).toEqual([])
})
it('withdrawal timer remains active before expiry and expires at the boundary',()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date('2026-11-02T00:00:00Z'))
  expect(evaluateQuarantine('2026-11-01',3)).toMatchObject({isQuarantined:true,daysRemaining:2})
  vi.setSystemTime(new Date('2026-11-04T00:00:00Z'))
  expect(evaluateQuarantine('2026-11-01',3)).toMatchObject({isQuarantined:false,daysRemaining:0})
})
it('tank-mix results do not depend on the input order',()=>{
  const ids=COMMON_SPRAY_CHEMICALS.map(c=>c.id)
  const forward=evaluateTankMix(ids),reverse=evaluateTankMix([...ids].reverse())
  expect(forward.severity).toBe(reverse.severity);expect(forward.isCompatible).toBe(reverse.isCompatible)
  expect(forward.conflicts.length).toBeGreaterThan(0)
})
