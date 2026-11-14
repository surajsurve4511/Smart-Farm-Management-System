import pg, { type QueryResult, type QueryResultRow } from 'pg'
import type { Pool as PgPool } from 'pg'

const PoolConstructor = pg.Pool || (pg as unknown as { default?: { Pool: typeof pg.Pool } }).default?.Pool

// Global connection pool for Next.js to prevent connection exhaustion in serverless/dev reload
declare global {
  var __pgPool: PgPool | undefined
}

function getPool(): PgPool {
  if (global.__pgPool) {
    return global.__pgPool
  }

  const pool = new PoolConstructor({
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '',
    database: process.env.PGDATABASE || 'smart_farm_db',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  })

  pool.on('error', (err: Error) => {
    console.error('Unexpected error on idle PostgreSQL client:', err)
  })

  // Assign pool globally in all environments to prevent pool leaks across re-imports
  global.__pgPool = pool

  return pool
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
