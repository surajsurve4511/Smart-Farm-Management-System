'use server'

import { query } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { generateYieldPrediction } from '@/lib/gemini'
import { wrapUntrustedContext, sanitizeUntrustedContent } from '@/lib/validation'
import { formatRevenueEstimate, formatYieldComparison, formatYieldConfidence, formatYieldFactors, formatYieldValue } from './format'

type YieldPlotRow = {
  id: string
  name: string
  area_acres: string | number | null
  current_crop: string | null
  crop_stage: string | null
  sowing_date: string | null
}

type YieldLogRow = {
  plot_id: string | null
  notes: string | null
  ai_analysis: string | null
  weather_condition: string | null
  temperature_celsius: string | number | null
  soil_moisture_percentage: string | number | null
  pest_observed: boolean
  disease_observed: boolean
  created_at: string | Date
}

export async function getYieldPredictions() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  // Get farmer's plots
  const plotsRes = await query<YieldPlotRow>(
    'SELECT id, name, area_acres, current_crop, crop_stage, sowing_date FROM public.plots WHERE farmer_id = $1',
    [user.id]
  )
  const plots = plotsRes.rows || []

  if (plots.length === 0) return []

  // Get recent daily logs for context
  const logsRes = await query<YieldLogRow>(
    `SELECT plot_id, notes, ai_analysis, weather_condition, temperature_celsius,
            soil_moisture_percentage, pest_observed, disease_observed, created_at
     FROM public.daily_logs
     WHERE farmer_id = $1
     ORDER BY created_at DESC
     LIMIT 30`,
    [user.id]
  )
  const logs = logsRes.rows || []

  // Generate predictions for each plot with a crop
  const predictions = []
  for (const plot of plots) {
    if (!plot.current_crop) continue

    const plotLogs = logs.filter(log => log.plot_id === plot.id)
    const rawSummary = plotLogs
      .slice(0, 5)
      .map(
        log =>
          `Date: ${new Date(log.created_at).toLocaleDateString()}. Weather: ${sanitizeUntrustedContent(log.weather_condition || 'N/A')}. Moisture: ${log.soil_moisture_percentage ?? 'N/A'}%. Temp: ${log.temperature_celsius ?? 'N/A'}°C. Pest: ${log.pest_observed ? 'Yes' : 'No'}. Notes: ${sanitizeUntrustedContent(log.notes || 'N/A')}. AI: ${sanitizeUntrustedContent(log.ai_analysis || 'N/A')}`
      )
      .join('\n')
    const logSummary = wrapUntrustedContext(rawSummary || 'No historical logs available yet.', 'untrusted_farm_context')

    try {
      const rawPrediction = await generateYieldPrediction({
        plotName: plot.name,
        crop: plot.current_crop,
        area: Number(plot.area_acres) || 1,
        cropStage: plot.crop_stage || 'vegetative',
        historicalLogs: logSummary,
      })

      const parsed = parsePrediction(rawPrediction)

      predictions.push({
        plot_name: plot.name,
        crop: plot.current_crop,
        area: plot.area_acres,
        crop_stage: plot.crop_stage,
        sowing_date: plot.sowing_date,
        predicted_yield_per_acre: formatYieldValue(parsed.predicted_yield_per_acre),
        total_yield: formatYieldValue(parsed.total_yield),
        confidence: formatYieldConfidence(parsed.confidence),
        factors: formatYieldFactors(parsed.factors),
        revenue_range: formatRevenueEstimate(parsed.revenue_range),
        comparison: formatYieldComparison(parsed.comparison),
        log_count: plotLogs.length,
      })
    } catch {
      predictions.push({
        plot_name: plot.name,
        crop: plot.current_crop,
        area: plot.area_acres,
        crop_stage: plot.crop_stage,
        sowing_date: plot.sowing_date,
        predicted_yield_per_acre: 'N/A',
        total_yield: 'N/A',
        confidence: 'low',
        factors: ['Insufficient data for prediction'],
        revenue_range: 'N/A',
        comparison: 'N/A',
        log_count: 0,
      })
    }
  }

  return predictions
}

function parsePrediction(rawPrediction: string): Record<string, unknown> {
  try {
    const jsonMatch = rawPrediction.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return {}
    const value: unknown = JSON.parse(jsonMatch[0])
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : {}
  } catch {
    return {}
  }
}
