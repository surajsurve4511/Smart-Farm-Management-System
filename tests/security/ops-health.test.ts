import { describe, it, expect, vi } from 'vitest'
import { GET } from '@/app/api/healthz/route'
import * as db from '@/lib/db'

describe('Gate 5: Production Ops & Healthcheck Suite', () => {
  it('returns healthy status when database is operational', async () => {
    const mockQuery = vi.spyOn(db, 'query').mockImplementation(async (sql: string) => {
      if (sql.includes('SELECT 1')) {
        return { rows: [{ live: 1 }], rowCount: 1, command: 'SELECT', oid: 0, fields: [] }
      }
      if (sql.includes('pg_extension')) {
        return { rows: [{ extversion: '0.8.1' }], rowCount: 1, command: 'SELECT', oid: 0, fields: [] }
      }
      return { rows: [], rowCount: 0, command: 'SELECT', oid: 0, fields: [] }
    })

    const response = await GET()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.status).toBe('healthy')
    expect(json.services.database.status).toBe('connected')
    expect(json.services.database.pgvector).toBe('enabled (0.8.1)')
    expect(json.services.memory.heapUsedMb).toBeGreaterThan(0)
    expect(response.headers.get('Cache-Control')).toContain('no-store')

    mockQuery.mockRestore()
  })

  it('returns 503 unhealthy status when database connection fails', async () => {
    const mockQuery = vi.spyOn(db, 'query').mockRejectedValue(new Error('Connection terminated'))

    const response = await GET()
    const json = await response.json()

    expect(response.status).toBe(503)
    expect(json.status).toBe('unhealthy')
    expect(json.services.database.status).toBe('disconnected')
    expect(json.services.database.error).toBe('Connection terminated')

    mockQuery.mockRestore()
  })
})
