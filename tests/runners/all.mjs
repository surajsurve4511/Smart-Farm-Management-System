/** Run every regression suite and the production build sequentially. Codex, 2026-10-27. */
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
if (args.some(arg => !['--headed', '--regression'].includes(arg))) throw new Error('Usage: npm run test:all [-- --headed]')
const stages = [
  ['Unit/security', ['node_modules/vitest/vitest.mjs', 'run']],
  ['Database security', ['tests/runners/security-db.mjs']],
  ['Feature workflows (real SQL, mocked AI)', ['tests/runners/features-db.mjs']],
  ['Real local embeddings', ['tests/integration/embeddings.mjs']],
  ['Browser regressions', ['tests/runners/ui.mjs', ...args.filter(arg => arg === '--headed')]],
  ['Production build', ['node_modules/next/dist/bin/next', 'build']],
]
if (!args.includes('--regression')) stages.push(['Production acceptance contracts', ['tests/runners/features-db.mjs', '--acceptance']])
for (const [name, command] of stages) {
  console.log(`\nRunning: ${name}`)
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, command, {
      cwd: fileURLToPath(new URL('../..', import.meta.url)),
      env: { ...process.env, RUN_OLLAMA_UI: '1' }, stdio: 'inherit',
    })
    child.on('error', reject)
    child.on('exit', code => resolve(code ?? 1))
  })
  if (code !== 0) { console.error(`FAILED: ${name}`); process.exitCode = 1; break }
  console.log(`PASSED: ${name}`)
}
