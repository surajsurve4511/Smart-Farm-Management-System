/** Prototype response tests only; no real fleet dispatch is implemented. Codex, 2026-11-05. */
import { expect,it } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from '../../src/app/api/swarm/orchestration/route'
it.each([['laser_weeding',50],['nano_dosing',15],['hyperspectral_scan',3],['harvesting',120]])('prototype %s returns its configured allocation',async(task,bots)=>{
  const response=await POST(new NextRequest('http://localhost/api/swarm/orchestration',{method:'POST',body:JSON.stringify({plot_id:'fixture',task_type:task,priority:'low'})}))
  expect(response.status).toBe(200);expect(await response.json()).toMatchObject({bots_assigned:bots,status:'fleet_dispatched',dispatch_id:expect.stringMatching(/^SWARM-DSP-/)})
})
it('prototype rejects missing task fields',async()=>{
  const response=await POST(new NextRequest('http://localhost/api/swarm/orchestration',{method:'POST',body:'{}'}));expect(response.status).toBe(400)
})
