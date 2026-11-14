/** Run UI regressions with installed Chrome when available. Codex, 2026-10-27. */
import { randomBytes } from 'node:crypto'
import { createTestDatabase, initializeTestDatabase } from '../helpers/database.mjs'
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const env = { ...process.env }
if (!env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH && existsSync('/usr/bin/google-chrome')) {
  env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = '/usr/bin/google-chrome'
}
const database = await createTestDatabase('farm_browser_test')
try {
  await initializeTestDatabase(database, true)
  // The app prefers DATABASE_URL over PGDATABASE, so clear it to keep this run isolated.
  Object.assign(env, { DATABASE_URL: '', PGDATABASE: database.name, FARM_E2E_DATABASE: database.name, AUTH_SECRET: randomBytes(32).toString('hex'), GEMINI_API_KEY: process.env.RUN_GEMINI_UI === '1' ? process.env.GEMINI_API_KEY || '' : '', MARKET_PRICE_API_KEY: '', WEATHER_API_KEY: '', FARM_TEST_PORT: '3101' })
  process.exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [
      'node_modules/@playwright/test/cli.js', 'test',
      `--output=${join(tmpdir(), 'farm-ui-test-results')}`, ...process.argv.slice(2),
    ], { cwd: fileURLToPath(new URL('../..', import.meta.url)), env, stdio: 'inherit' })
    child.on('error', reject)
    child.on('exit', code => resolve(code ?? 1))
  })
} finally { await database.cleanup() }
