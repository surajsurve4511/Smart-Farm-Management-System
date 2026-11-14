import pg from 'pg'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const {
  PGHOST = 'localhost',
  PGPORT = 5432,
  PGUSER = 'postgres',
  PGPASSWORD = '',
  PGDATABASE = 'smart_farm_db',
} = process.env

const clientConfig = {
  host: PGHOST,
  port: Number(PGPORT),
  user: PGUSER,
  password: PGPASSWORD,
}

async function setup() {
  console.log(`🔌 Connecting to local PostgreSQL at ${PGHOST}:${PGPORT} as user '${PGUSER}'...`)

  // Step 1: Connect to default postgres DB to check/create target database
  const defaultClient = new pg.Client({
    ...clientConfig,
    database: 'postgres',
  })

  try {
    await defaultClient.connect()
    console.log('✅ Connected to PostgreSQL server successfully!')
  } catch (err) {
    console.error('❌ Failed to connect to PostgreSQL server:')
    console.error(err.message)
    console.error('\n👉 Please make sure PostgreSQL is running and you have set your password in .env.local (PGPASSWORD).')
    process.exit(1)
  }

  try {
    // Check if target database exists
    const checkDb = await defaultClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [PGDATABASE]
    )

    if (checkDb.rowCount === 0) {
      console.log(`🔨 Creating database "${PGDATABASE}"...`)
      await defaultClient.query(`CREATE DATABASE "${PGDATABASE}"`)
      console.log(`✅ Database "${PGDATABASE}" created.`)
    } else {
      console.log(`ℹ️  Database "${PGDATABASE}" already exists.`)
    }
  } catch (err) {
    console.error(`❌ Error verifying/creating database "${PGDATABASE}":`, err.message)
    await defaultClient.end()
    process.exit(1)
  } finally {
    await defaultClient.end()
  }

  // Step 2: Connect to the target database and execute local_schema.sql
  console.log(`🔌 Connecting to database "${PGDATABASE}" to run schema migrations...`)
  const targetClient = new pg.Client({
    ...clientConfig,
    database: PGDATABASE,
  })

  try {
    await targetClient.connect()
    console.log('✅ Connected to target database!')

    const schemaPath = path.resolve(__dirname, '../local_schema.sql')
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8')

    console.log('📜 Executing local_schema.sql (enabling pgvector, tables, vector functions)...')
    await targetClient.query(schemaSql)
    await targetClient.query(fs.readFileSync(path.resolve(__dirname, 'migrations/001-local-embeddings.sql'), 'utf-8'))
    console.log('✅ Database schema and seed data applied successfully!')

    // Test pgvector extension
    const vectorCheck = await targetClient.query(
      "SELECT extname, extversion FROM pg_extension WHERE extname = 'vector'"
    )
    if (vectorCheck.rowCount > 0) {
      console.log(`🚀 pgvector extension verified! (version: ${vectorCheck.rows[0].extversion})`)
    } else {
      console.warn('⚠️  pgvector extension was not detected.')
    }

    console.log('\n🎉 Local database setup completed successfully!')
  } catch (err) {
    console.error('❌ Error executing schema:', err.message)
    process.exit(1)
  } finally {
    await targetClient.end()
  }
}

setup()
