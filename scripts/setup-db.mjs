import pg from 'pg'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const {
  DATABASE_URL,
  PGHOST = 'localhost',
  PGPORT = 5432,
  PGUSER = 'postgres',
  PGPASSWORD = '',
  PGDATABASE = 'smart_farm_db',
} = process.env

const localClientConfig = {
  host: PGHOST,
  port: Number(PGPORT),
  user: PGUSER,
  password: PGPASSWORD,
}

async function setup() {
  const targetClient = DATABASE_URL
    ? new pg.Client({ connectionString: DATABASE_URL })
    : await createLocalTargetClient()
  await applyBaseSchema(targetClient, DATABASE_URL ? 'DATABASE_URL target' : PGDATABASE)
}

async function createLocalTargetClient() {
  console.log(`Connecting to local PostgreSQL at ${PGHOST}:${PGPORT} as ${PGUSER}...`)
  const admin = new pg.Client({ ...localClientConfig, database: 'postgres' })
  try {
    await admin.connect()
    const result = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [PGDATABASE])
    if (result.rowCount === 0) {
      const safeName = PGDATABASE.replaceAll('"', '""')
      await admin.query(`CREATE DATABASE "${safeName}"`)
      console.log(`Created local database ${PGDATABASE}.`)
    }
  } catch (error) {
    console.error('Could not prepare the local PostgreSQL database.', getErrorMessage(error))
    throw error
  } finally {
    await admin.end()
  }
  return new pg.Client({ ...localClientConfig, database: PGDATABASE })
}

async function applyBaseSchema(client, targetLabel) {
  try {
    await client.connect()
    console.log(`Applying the base schema to ${targetLabel}...`)
    const schemaSql = fs.readFileSync(path.resolve(__dirname, '../local_schema.sql'), 'utf8')
    const vectorSql = fs.readFileSync(path.resolve(__dirname, 'migrations/001-local-embeddings.sql'), 'utf8')
    await client.query(schemaSql)
    await client.query(vectorSql)
    const extension = await client.query("SELECT extversion FROM pg_extension WHERE extname = 'vector'")
    if (extension.rowCount === 0) throw new Error('pgvector is not enabled on the target database')
    console.log(`Base schema and pgvector ${extension.rows[0].extversion} are ready.`)
    console.log('Run npm run db:migrate next to apply feature and security migrations.')
  } finally {
    await client.end()
  }
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : 'Unknown database setup error'
}

setup().catch(error => {
  console.error('Database setup failed.', getErrorMessage(error))
  process.exitCode = 1
})
