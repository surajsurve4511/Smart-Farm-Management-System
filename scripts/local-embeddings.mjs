import dotenv from 'dotenv'
import pg from 'pg'
import { readFile } from 'node:fs/promises'
import { embedTextWithFallback } from '../src/lib/embeddings.ts'
dotenv.config({ path: '.env.local', quiet: true })
if (!['localhost', '127.0.0.1', '::1'].includes(process.env.PGHOST || 'localhost')) throw new Error('This migration CLI only operates on local PostgreSQL')
const client = new pg.Client({ host: process.env.PGHOST || 'localhost', port: Number(process.env.PGPORT || 5432), user: process.env.PGUSER || 'postgres', password: process.env.PGPASSWORD || '', database: process.env.PGDATABASE || 'smart_farm_db' })
try {
  await client.connect()
  await client.query(await readFile(new URL('./migrations/001-local-embeddings.sql', import.meta.url), 'utf8'))
  console.log('Local embedding schema ready; legacy vectors preserved.')
  if (process.argv.includes('--reindex')) {
    for (const table of ['daily_logs', 'schemes']) {
      let cursor = '00000000-0000-0000-0000-000000000000', count = 0
      while (true) {
        const { rows } = await client.query(`SELECT *, xmin::text AS revision FROM public.${table} WHERE id > $1 AND (local_embedding IS NULL OR local_embedding_model IS DISTINCT FROM $2) ORDER BY id LIMIT 20`, [cursor, EMBEDDING_MODEL_ID])
        if (!rows.length) break
        for (const row of rows) {
          cursor = row.id
          const text = table === 'daily_logs'
            ? `Weather: ${row.weather_condition}. Moisture: ${row.soil_moisture_percentage}%. Temperature: ${row.temperature_celsius}. Activities: ${(row.activities_performed || []).join(', ')}. Notes: ${row.notes || ''}. Analysis: ${row.ai_analysis || ''}`
            : `${row.title}: ${row.description}. Category: ${row.category}. Provider: ${row.provider}. Benefit: ${row.benefit_amount}.`
          const embedding = await embedTextWithFallback(text)
          const result = await client.query(`UPDATE public.${table} SET local_embedding = $1::vector, local_embedding_model = $2 WHERE id = $3 AND xmin::text = $4`, [JSON.stringify(embedding.vector), embedding.modelId, row.id, row.revision])
          count += result.rowCount
        }
      }
      console.log(`${table}: indexed ${count} records locally.`)
    }
  }
} finally { await client.end() }
