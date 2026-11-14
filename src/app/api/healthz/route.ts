import { NextResponse } from "next/server"
import { query } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function GET() {
  const startTime = Date.now()
  let dbConnected = false
  let vectorVersion: string | null = null
  let errorMessage: string | null = null

  try {
    const dbRes = await query<{ live: number }>("SELECT 1 as live")
    dbConnected = dbRes.rows.length > 0 && dbRes.rows[0].live === 1

    const vectorRes = await query<{ extversion: string }>(
      "SELECT extversion FROM pg_extension WHERE extname = 'vector' LIMIT 1"
    )
    if (vectorRes.rows.length > 0) {
      vectorVersion = vectorRes.rows[0].extversion
    }
  } catch (err: any) {
    dbConnected = false
    errorMessage = err?.message || "Database connection error"
  }

  const responseTimeMs = Date.now() - startTime
  const memory = process.memoryUsage()

  const payload = {
    status: dbConnected ? "healthy" : "unhealthy",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    responseTimeMs,
    services: {
      database: {
        status: dbConnected ? "connected" : "disconnected",
        pgvector: vectorVersion ? `enabled (${vectorVersion})` : "disabled",
        error: errorMessage,
      },
      memory: {
        rssMb: Math.round(memory.rss / 1024 / 1024),
        heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024),
        heapTotalMb: Math.round(memory.heapTotal / 1024 / 1024),
      },
    },
    version: "1.0.0",
  }

  return NextResponse.json(payload, {
    status: dbConnected ? 200 : 503,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    },
  })
}
