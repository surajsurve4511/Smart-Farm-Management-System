/** Require test ownership for every page, route handler and action module. Codex, 2026-11-05. */
import { readdirSync,existsSync,readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect,it } from 'vitest'
const map:Record<string,{tests:string[];remaining:string[]}>=JSON.parse(readFileSync('tests/feature-map.json','utf8'))
function sources(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?sources(join(dir,entry.name)):/^(page\.tsx|route\.ts|actions\.ts|.+-actions\.ts)$/.test(entry.name)?[join(dir,entry.name)]:[])}
it('every feature entry point has an explicit test mapping',()=>{
  expect(sources('src/app').filter(path=>!map[path])).toEqual([])
})
it.each(Object.entries(map))('mapped tests exist for %s',(source,entry)=>{
  expect(existsSync(source)).toBe(true);expect(entry.tests.length).toBeGreaterThan(0)
  for(const test of entry.tests) expect(existsSync(test),test).toBe(true)
})
