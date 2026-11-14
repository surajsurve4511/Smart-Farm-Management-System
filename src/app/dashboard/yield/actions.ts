'use server'

import { query } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { generateYieldPrediction } from '@/lib/gemini'
import { wrapUntrustedContext, sanitizeUntrustedContent } from '@/lib/validation'

export async function getYieldPredictions() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  // Get farmer's plots
  const plotsRes = await query(
    'SELECT id, name, area_acres, current_crop, crop_stage, sowing_date FROM public.plots WHERE farmer_id = $1',
    [user.id]
  )
  const plots = plotsRes.rows || []

  if (plots.length === 0) return []

  // Get recent daily logs for context
  const logsRes = await query(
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

    const plotLogs = logs.filter((l: any) => l.plot_id === plot.id)
    const rawSummary = plotLogs
      .slice(0, 5)
      .map(
        (l: any) =>
          `Date: ${new Date(l.created_at).toLocaleDateString()}. Weather: ${sanitizeUntrustedContent(l.weather_condition)}. Moisture: ${l.soil_moisture_percentage}%. Temp: ${l.temperature_celsius}°C. Pest: ${l.pest_observed ? 'Yes' : 'No'}. Notes: ${sanitizeUntrustedContent(l.notes || 'N/A')}. AI: ${sanitizeUntrustedContent(l.ai_analysis || 'N/A')}`
      )
      .join('\n')
    const logSummary = wrapUntrustedContext(rawSummary || 'No historical logs available yet.', 'untrusted_farm_context')

    try {
      const rawPrediction = await generateYieldPrediction({
        plotName: plot.name,
        crop: plot.current_crop,
        area: parseFloat(plot.area_acres) || 1,
        cropStage: plot.crop_stage || 'vegetative',
        historicalLogs: logSummary,
      })

      // Parse the JSON response from Gemini
      let parsed: any = {}
      try {
        const jsonMatch = rawPrediction.match(/\{[\s\S]*\}/)
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0])
      } catch {
        /* use defaults */
      }

      predictions.push({
        plot_name: plot.name,
        crop: plot.current_crop,
        area: plot.area_acres,
        crop_stage: plot.crop_stage,
        sowing_date: plot.sowing_date,
        predicted_yield_per_acre: parsed.predicted_yield_per_acre || 'N/A',
        total_yield: parsed.total_yield || 'N/A',
        confidence: parsed.confidence || 'medium',
        factors: parsed.factors || [],
        revenue_range: parsed.revenue_range || 'N/A',
        comparison: parsed.comparison || 'N/A',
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
