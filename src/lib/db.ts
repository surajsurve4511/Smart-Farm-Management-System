import pg, { type QueryResult, type QueryResultRow } from 'pg'
import type { Pool as PgPool } from 'pg'
import 'server-only'

const PoolConstructor = pg.Pool || (pg as unknown as { default?: { Pool: typeof pg.Pool } }).default?.Pool

// Global connection pool for Next.js to prevent connection exhaustion in serverless/dev reload
declare global {
  var __pgPool: PgPool | undefined
}

function getPool(): PgPool {
  if (global.__pgPool) {
    return global.__pgPool
  }

  const connectionString = process.env.DATABASE_URL?.trim()
  const pool = new PoolConstructor({
    ...(connectionString
      ? { connectionString }
      : {
          host: process.env.PGHOST || 'localhost',
          port: Number(process.env.PGPORT || 5432),
          user: process.env.PGUSER || 'postgres',
          password: process.env.PGPASSWORD || '',
          database: process.env.PGDATABASE || 'smart_farm_db',
        }),
    max: getPoolMax(),
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  })

  pool.on('error', (err: Error) => {
    console.error('Unexpected error on idle PostgreSQL client:', err)
  })

  // Assign pool globally in all environments to prevent pool leaks across re-imports
  global.__pgPool = pool

  return pool
}

function getPoolMax(): number {
  const fallback = process.env.VERCEL === '1' ? 3 : 20
  const configured = Number(process.env.PG_POOL_MAX)
  return Number.isInteger(configured) && configured > 0 ? Math.min(configured, 20) : fallback
}

export const pool = getPool()

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const start = Date.now()
  try {
    const res = await pool.query<T>(text, params)
    const duration = Date.now() - start
    if (process.env.DEBUG_SQL === 'true') {
      console.log('Executed query', { text, duration, rows: res.rowCount })
    }
    return res
  } catch (error) {
    console.error('PostgreSQL query error:', { text, error })
    throw error
  }
}

/**
 * Format a Javascript number array into a pgvector string representation: '[0.1,0.2,...]'
 */
export function toSqlVector(vector: number[]): string {
  return `[${vector.join(',')}]`
}
