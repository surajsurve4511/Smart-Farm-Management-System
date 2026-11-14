/** Real Ollama/pgvector regression checks in a disposable database. Codex, 2026-10-27. */
import dotenv from 'dotenv'
import pg from 'pg'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
dotenv.config({ path: '.env.local', quiet: true })
register(new URL('../mocks/server-only-loader.mjs', import.meta.url), import.meta.url)
const { embedText, EMBEDDING_MODEL_ID } = await import('../../src/lib/embeddings.ts')
const host = process.env.PGHOST || 'localhost'
if (!['localhost', '127.0.0.1', '::1'].includes(host)) throw new Error('Local database required')
const config = { host, port: Number(process.env.PGPORT || 5432), user: process.env.PGUSER || 'postgres', password: process.env.PGPASSWORD || '' }
const database = `farm_embedding_test_${randomBytes(8).toString('hex')}`
const admin = new pg.Client({ ...config, database: 'postgres' })
const client = new pg.Client({ ...config, database })
let created = false
try {
  const start = performance.now()
  const vector = await embedText('Rice leaves are yellow after flooding.')
  const queryVector = await embedText('Why are my rice leaves turning yellow?', 'query')
  console.log(`Real Ollama document + query: ${Math.round(performance.now() - start)} ms; dimensions: ${vector.length}`)
  await admin.connect(); await admin.query(`CREATE DATABASE "${database}"`); created = true
  await client.connect()
  await client.query(await readFile(new URL('../../local_schema.sql', import.meta.url), 'utf8'))
  await client.query(await readFile(new URL('../../scripts/migrations/001-local-embeddings.sql', import.meta.url), 'utf8'))
  // Test fixtures are isolated in a disposable database, never the user's farm database.
  await client.query('ALTER TABLE daily_logs DROP CONSTRAINT daily_logs_farmer_id_fkey')
  const owner = '11111111-1111-4111-8111-111111111111', other = '22222222-2222-4222-8222-222222222222'
  for (const [farmer, model, note] of [[owner, EMBEDDING_MODEL_ID, 'owned'], [other, EMBEDDING_MODEL_ID, 'foreign'], [owner, 'legacy-model', 'wrong model']]) {
    await client.query('INSERT INTO daily_logs(farmer_id, notes, local_embedding, local_embedding_model) VALUES($1,$2,$3::vector,$4)', [farmer, note, JSON.stringify(vector), model])
  }
  await client.query('INSERT INTO daily_logs(farmer_id,notes,embedding) VALUES($1,$2,$3::vector)', [owner, 'legacy vector only', JSON.stringify(vector)])
  const result = await client.query('SELECT * FROM match_local_daily_logs($1::vector,$2,$3,$4::uuid,$5)', [JSON.stringify(queryVector), 0.65, 10, owner, EMBEDDING_MODEL_ID])
  assert.equal(result.rows.length, 1); assert.equal(result.rows[0].notes, 'owned')
  assert.ok(Number.isFinite(result.rows[0].similarity))
  console.log(`PASS: real pgvector retrieval; farmer isolation; model isolation; legacy vector exclusion. Similarity: ${result.rows[0].similarity.toFixed(3)}`)
} finally {
  await client.end()
  if (created) await admin.query(`DROP DATABASE "${database}" WITH (FORCE)`)
  await admin.end()
}
