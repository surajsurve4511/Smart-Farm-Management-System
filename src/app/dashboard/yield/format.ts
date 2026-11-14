/** Normalize yield-model revenue output for the page. Codex, 2026-11-14. */

export function formatRevenueEstimate(value: unknown): string {
  if (typeof value === 'string') return value.trim() || 'N/A'
  if (!isRecord(value)) return 'N/A'

  const range = [formatRupees(value.min_inr), formatRupees(value.max_inr)]
    .filter(Boolean)
    .join(' – ')
  const notes = typeof value.notes === 'string' ? value.notes.trim() : ''
  return [range || 'N/A', notes].filter(Boolean).join(' · ')
}

export function formatYieldComparison(value: unknown): string {
  if (typeof value === 'string') return value.trim() || 'N/A'
  if (!isRecord(value)) return 'N/A'

  const average = formatYieldValue(value.average_indian_yield_per_acre)
  const averageText = average === 'N/A' ? '' : `Indian average: ${average} qtl/acre`
  const notes = typeof value.notes === 'string' ? value.notes.trim() : ''
  return [averageText, notes].filter(Boolean).join(' · ') || 'N/A'
}

export function formatYieldValue(value: unknown): number | string {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) return value.trim()
  return 'N/A'
}

export function formatYieldConfidence(value: unknown): string {
  if (typeof value === 'string') return value.trim() || 'medium'
  if (!isRecord(value)) return 'medium'

  for (const key of ['level', 'confidence', 'rating']) {
    const candidate = value[key]
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim()
  }
  return 'medium'
}

export function formatYieldFactors(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map(formatYieldFactor).filter(Boolean)
}

function formatYieldFactor(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (!isRecord(value)) return ''

  const label = firstString(value, ['factor', 'name', 'title'])
  const detail = firstString(value, ['description', 'impact', 'notes'])
  return [label, detail].filter(Boolean).join(': ')
}

function firstString(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function formatRupees(value: unknown): string {
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return ''
    const parsed = Number(text)
    if (!Number.isFinite(parsed)) return text
    return formatCurrency(parsed)
  }
  if (typeof value !== 'number') return ''
  return formatCurrency(value)
}

function formatCurrency(amount: number): string {
  if (!Number.isFinite(amount)) return ''

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}
