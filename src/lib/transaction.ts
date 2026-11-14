/** Execute atomic work on one checked-out PostgreSQL connection. Codex, 2026-10-26. */
import type { PoolClient } from 'pg'
import { pool } from './db'

/** Commit all database work together, roll back on failure, and always release the connection. */
export async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect()
  let clientError: Error | null = null
  try {
    await client.query('BEGIN')
    const value = await work(client)
    await client.query('COMMIT')
    return value
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch (rollbackError) {
      clientError = rollbackError instanceof Error ? rollbackError : new Error(String(rollbackError))
      console.error('PostgreSQL transaction rollback failed; connection will be destroyed:', clientError)
    }
    throw error
  } finally {
    if (clientError) {
      client.release(clientError)
    } else {
      client.release()
    }
  }
}
