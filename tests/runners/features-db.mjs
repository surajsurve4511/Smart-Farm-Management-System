/** Real-schema feature tests with mocked AI; never uses the app database. Codex, 2026-10-27. */
import { spawn } from 'node:child_process'
import { createTestDatabase, initializeTestDatabase } from '../helpers/database.mjs'
const database = await createTestDatabase('farm_features_test')
try {
  await initializeTestDatabase(database)
  process.exitCode = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.features.config.ts', ...process.argv.slice(2).filter(arg => arg !== '--acceptance')], {
      stdio: 'inherit', env: { ...process.env, DATABASE_URL: '', PGDATABASE: database.name, FARM_FEATURE_TEST_DATABASE: database.name, FARM_ACCEPTANCE: process.argv.includes('--acceptance') ? '1' : '0' },
    })
    child.on('error', reject); child.on('exit', code => resolve(code ?? 1))
  })
} finally { await database.cleanup() }
