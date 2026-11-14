'use client'

import { useState, useEffect, useCallback } from 'react'
import { Sprout, BarChart3, Sparkles, RefreshCw, MapPinned } from 'lucide-react'
import { getYieldPredictions } from './actions'
import { formatRevenueEstimate, formatYieldConfidence, formatYieldComparison } from './format'
import Link from 'next/link'

type YieldPrediction = {
  plot_name: string
  crop: string
  area: string | number | null
  crop_stage: string | null
  sowing_date?: string | null
  predicted_yield_per_acre: number | string
  total_yield: number | string
  confidence: string
  factors: string[]
  revenue_range: unknown
  comparison: string
  log_count: number
}

export default function YieldPage() {
  const [predictions, setPredictions] = useState<YieldPrediction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getYieldPredictions() as YieldPrediction[]
      setPredictions(data)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Yield forecasts could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const confidenceColor = (c: string) => {
    if (c === 'high') return 'emerald'
    if (c === 'medium') return 'amber'
    return 'red'
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in-up">
        <div className="skeleton h-12 w-1/3 rounded-xl" />
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="skeleton h-64 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">HARVEST FORECASTING &amp; ANALYTICS</p>
          <h1>Yield Prediction Engine<span className="purple-text">.</span></h1>
          <p style={{ maxWidth: 660, lineHeight: 1.8, fontSize: 13, color: 'var(--muted)' }}>
            AI-powered yield forecasts from your daily log history correlated with regional ICAR agronomic benchmarks.
          </p>
        </div>
        <button onClick={load} className="btn-secondary text-xs flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Regenerate
        </button>
      </header>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {predictions.length === 0 ? (
        <div className="workspace-empty py-16">
          <div className="w-16 h-16 rounded-2xl bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 flex items-center justify-center mb-3">
            <MapPinned className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold">No crops to predict</h2>
          <p>Add plots with active crops to generate yield predictions from your historical logs.</p>
          <Link href="/dashboard/farms" className="button button-purple mt-2">
            <Sprout className="w-4 h-4" /> Go to My Farms
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {predictions.map((p, i) => (
            <div key={i} className="panel p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6 pb-4 border-b border-[var(--line)]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                    <Sprout className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{p.plot_name}</h3>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                      {p.crop} • {p.area || '—'} acres • {p.crop_stage || 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge badge-${confidenceColor(p.confidence)}`}>
                    {formatYieldConfidence(p.confidence)} confidence
                  </span>
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>
                    {p.log_count} logs analyzed
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="farm-inset p-4 rounded-xl">
                  <p className="eyebrow mb-1">Yield / Acre</p>
                  <p className="text-2xl font-bold font-mono">
                    {typeof p.predicted_yield_per_acre === 'number' ? `${p.predicted_yield_per_acre} qtl` : p.predicted_yield_per_acre}
                  </p>
                </div>
                <div className="farm-inset p-4 rounded-xl">
                  <p className="eyebrow mb-1">Total Yield</p>
                  <p className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    {typeof p.total_yield === 'number' ? `${p.total_yield} qtl` : p.total_yield}
                  </p>
                </div>
                <div className="farm-inset p-4 rounded-xl">
                  <p className="eyebrow mb-1">Revenue Estimate</p>
                  <p className="text-2xl font-bold font-mono text-purple-600 dark:text-purple-400">
                    {formatRevenueEstimate(p.revenue_range)}
                  </p>
                </div>
              </div>

              {p.factors && p.factors.length > 0 && (
                <div className="mb-4">
                  <p className="eyebrow mb-2">Key Factors</p>
                  <div className="flex flex-wrap gap-2">
                    {p.factors.map((f: string, j: number) => (
                      <span key={j} className="text-xs px-3 py-1 rounded-lg farm-inset border border-[var(--line)]">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {p.comparison && p.comparison !== 'N/A' && (
                <div className="farm-inset p-3.5 rounded-xl border border-[var(--line)]">
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                    <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                    <span>vs Indian Average: {formatYieldComparison(p.comparison)}</span>
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* How it works */}
      <div className="panel p-6 sm:p-8">
        <h3 className="font-bold mb-6 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500" />
          How RAG Yield Prediction Works
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { step: '1', title: 'Daily Logs', desc: 'Your field observations are embedded as 768-dim vectors' },
            { step: '2', title: 'Vector Retrieval', desc: 'pgvector retrieves your most relevant historical data' },
            { step: '3', title: 'Gemini Analysis', desc: 'AI correlates soil, weather, pest data with ICAR benchmarks' },
            { step: '4', title: 'Prediction', desc: 'Yield forecast with confidence level and revenue estimate' },
          ].map(s => (
            <div key={s.step} className="farm-inset p-4 rounded-xl text-center">
              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 font-bold flex items-center justify-center mx-auto mb-2 text-xs">
                {s.step}
              </div>
              <p className="font-semibold text-sm">{s.title}</p>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

