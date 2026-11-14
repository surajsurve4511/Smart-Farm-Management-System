import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { PoolClient } from 'pg'
import { transaction } from '@/lib/transaction'
import { pool } from '@/lib/db'

vi.mock('@/lib/db', () => {
  return {
    pool: {
      connect: vi.fn(),
    },
  }
})

describe('transaction lifecycle & error trapping (CODE-05)', () => {
  const mockClient = {
    query: vi.fn(),
    release: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(pool.connect).mockResolvedValue(mockClient as unknown as PoolClient)
  })

  it('commits successfully and releases client cleanly with no error', async () => {
    mockClient.query.mockResolvedValueOnce({ rows: [] }) // BEGIN
    mockClient.query.mockResolvedValueOnce({ rows: [] }) // COMMIT

    const result = await transaction(async (client) => {
      await client.query('SELECT 1')
      return 'ok'
    })

    expect(result).toBe('ok')
    expect(mockClient.query).toHaveBeenCalledWith('BEGIN')
    expect(mockClient.query).toHaveBeenCalledWith('COMMIT')
    expect(mockClient.release).toHaveBeenCalledTimes(1)
    expect(mockClient.release).toHaveBeenCalledWith() // No error passed
  })

  it('rolls back on work error, rethrows original error, and releases client cleanly if rollback succeeds', async () => {
    mockClient.query.mockResolvedValueOnce({ rows: [] }) // BEGIN
    mockClient.query.mockResolvedValueOnce({ rows: [] }) // ROLLBACK

    const appError = new Error('Unique constraint violation 23505')

    await expect(
      transaction(async () => {
        throw appError
      })
    ).rejects.toThrow(appError)

    expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK')
    expect(mockClient.release).toHaveBeenCalledTimes(1)
    expect(mockClient.release).toHaveBeenCalledWith() // Clean release
  })

  it('traps rollback error, preserves original application error, and destroys tainted socket via release(err)', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const appError = new Error('Original application domain error')
    const rollbackErr = new Error('Connection terminated during rollback')

    mockClient.query.mockImplementation(async (sql: string) => {
      if (sql === 'BEGIN') return { rows: [] }
      if (sql === 'ROLLBACK') throw rollbackErr
      return { rows: [] }
    })

    await expect(
      transaction(async () => {
        throw appError
      })
    ).rejects.toThrow('Original application domain error')

    // Verified: Rollback error was logged
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('rollback failed; connection will be destroyed:'),
      rollbackErr
    )

    // Verified: Tainted connection destroyed by passing error to release
    expect(mockClient.release).toHaveBeenCalledTimes(1)
    expect(mockClient.release).toHaveBeenCalledWith(rollbackErr)

    consoleSpy.mockRestore()
  })
})
