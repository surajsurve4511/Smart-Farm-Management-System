/** Bounded per-process request budget for the local deployment. Codex, 2026-10-26. */
interface Window { count: number; resetAt: number }
const MAX_KEYS = 10_000
const WINDOW_MS = 60_000
const MAX_REQUESTS = 12
const buckets = new Map<string, Window>()

/** Enforce twelve requests per minute per authenticated account without unbounded key growth. */
export function consumeImageBudget(userId: string, now = Date.now()): boolean {
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key)
  const current = buckets.get(userId)
  if (current) {
    if (current.count >= MAX_REQUESTS) return false
    current.count += 1
    return true
  }
  if (buckets.size >= MAX_KEYS) return false
  buckets.set(userId, { count: 1, resetAt: now + WINDOW_MS })
  return true
}

const aiBuckets = new Map<string, Window>()
const MAX_AI_REQUESTS = 20

/** Enforce twenty AI generation requests per minute per authenticated account. */
export function consumeAiBudget(userId: string, now = Date.now()): boolean {
  for (const [key, bucket] of aiBuckets) if (bucket.resetAt <= now) aiBuckets.delete(key)
  const current = aiBuckets.get(userId)
  if (current) {
    if (current.count >= MAX_AI_REQUESTS) return false
    current.count += 1
    return true
  }
  if (aiBuckets.size >= MAX_KEYS) return false
  aiBuckets.set(userId, { count: 1, resetAt: now + WINDOW_MS })
  return true
}
