/** Model response formatting checks for the yield page. Codex, 2026-11-14. */
import { describe, expect, it } from 'vitest'
import { formatRevenueEstimate, formatYieldComparison, formatYieldConfidence, formatYieldFactors, formatYieldValue } from '../../src/app/dashboard/yield/format'

describe('formatRevenueEstimate', () => {
  it('formats the structured range returned by Gemini', () => {
    expect(formatRevenueEstimate({ min_inr: 80000, max_inr: 120000, notes: 'Based on current prices' }))
      .toBe('₹80,000 – ₹1,20,000 · Based on current prices')
  })

  it('keeps legacy string responses readable', () => {
    expect(formatRevenueEstimate('₹40,000–₹50,000')).toBe('₹40,000–₹50,000')
  })

  it('renders a safe fallback for unrecognized values', () => {
    expect(formatRevenueEstimate(null)).toBe('N/A')
    expect(formatRevenueEstimate({ notes: 'Estimate pending' })).toBe('N/A · Estimate pending')
  })

  it('normalizes structured comparison, confidence and factor responses', () => {
    expect(formatYieldComparison({ average_indian_yield_per_acre: 18, notes: 'Regional estimate' }))
      .toBe('Indian average: 18 qtl/acre · Regional estimate')
    expect(formatYieldConfidence({ level: 'high', notes: 'Strong history' })).toBe('high')
    expect(formatYieldFactors([{ factor: 'Moisture', description: 'Adequate' }, 'Healthy leaves']))
      .toEqual(['Moisture: Adequate', 'Healthy leaves'])
    expect(formatYieldValue({ value: 12 })).toBe('N/A')
  })
})
