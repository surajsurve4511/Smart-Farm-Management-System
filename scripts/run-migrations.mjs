#!/usr/bin/env node

import pg from 'pg'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../.env.local') })
dotenv.config({ path: path.resolve(__dirname, '../.env') })

const {
  DATABASE_URL,
  PGHOST = 'localhost',
  PGPORT = 5432,
  PGUSER = 'postgres',
  PGPASSWORD = '',
  PGDATABASE = 'smart_farm_db',
} = process.env

const clientConfig = DATABASE_URL
  ? { connectionString: DATABASE_URL }
  : {
      host: PGHOST,
      port: Number(PGPORT),
      user: PGUSER,
      password: PGPASSWORD,
      database: PGDATABASE,
    }

async function runMigrations() {
  console.log('📦 Smart Farm OS - Automated Schema Migration Runner')
  console.log('====================================================')

  const client = new pg.Client(clientConfig)

  try {
    await client.connect()
    console.log('🔌 Connected to database successfully.')

    // 1. Ensure migrations tracking table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        version VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `)

    // 2. Fetch applied migrations
    const appliedRes = await client.query('SELECT version FROM public.schema_migrations')
    const appliedSet = new Set(appliedRes.rows.map(r => r.version))

    // 3. Scan migrations directory
    const migrationsDir = path.resolve(__dirname, 'migrations')
    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort()

    console.log(`Found ${files.length} migration file(s) in scripts/migrations/`)

    let appliedCount = 0

    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log(`  ⏩  Skipping [${file}] (already applied)`)
        continue
      }

      console.log(`  🚀  Applying [${file}]...`)
      const filePath = path.join(migrationsDir, file)
      const sqlContent = fs.readFileSync(filePath, 'utf-8')

      await client.query('BEGIN')
      try {
        await client.query(sqlContent)
        await client.query(
          'INSERT INTO public.schema_migrations (version) VALUES ($1)',
          [file]
        )
        await client.query('COMMIT')
        console.log(`  ✅  Successfully applied [${file}]`)
        appliedCount++
      } catch (err) {
        await client.query('ROLLBACK')
        console.error(`  ❌  Failed to apply [${file}]:`, err.message)
        throw err
      }
    }

    // 4. Verify vector extension
    const vectorCheck = await client.query(
      "SELECT extname, extversion FROM pg_extension WHERE extname = 'vector'"
    )
    if (vectorCheck.rowCount > 0) {
      console.log(`✨ pgvector extension verified (version: ${vectorCheck.rows[0].extversion})`)
    } else {
      console.warn('⚠️  pgvector extension not installed in current database.')
    }

    console.log('====================================================')
    console.log(`🎉 Migration run complete. ${appliedCount} new migration(s) applied.`)
  } catch (err) {
    console.error('❌ Migration runner failed:', err.message)
    process.exit(1)
  } finally {
    await client.end()
  }
}

runMigrations()
