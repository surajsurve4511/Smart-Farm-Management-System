/** Provision a disposable local database for security integration tests. Codex, 2026-10-26. */
import dotenv from 'dotenv'
import pg from 'pg'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
dotenv.config({ path: '.env.local', quiet: true })
const host = process.env.PGHOST || 'localhost'
if (!['localhost', '127.0.0.1', '::1'].includes(host)) throw new Error('Security integration tests require local PostgreSQL')
const database = `farm_security_test_${randomBytes(8).toString('hex')}`
const admin = new pg.Client({ host, port: Number(process.env.PGPORT || 5432), user: process.env.PGUSER || 'postgres', password: process.env.PGPASSWORD || '', database: 'postgres' })
let created = false
try {
  await admin.connect()
  await admin.query(`CREATE DATABASE "${database}"`)
  created = true
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.integration.config.ts'], {
      stdio: 'inherit', env: { ...process.env, DATABASE_URL: '', PGDATABASE: database, FARM_SECURITY_TEST_DATABASE: database },
    })
    child.on('error', reject)
    child.on('exit', resolve)
  })
  if (code !== 0) process.exitCode = 1
} finally {
  // The generated identifier contains only a fixed prefix and random hex, never user input.
  if (created) await admin.query(`DROP DATABASE "${database}" WITH (FORCE)`)
  await admin.end()
}
