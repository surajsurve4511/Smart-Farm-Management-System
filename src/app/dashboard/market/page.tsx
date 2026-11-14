'use client'

import { useState, useEffect } from 'react'
import {
  TrendingUp, AlertTriangle, IndianRupee, Search, Filter,
  ArrowUpRight, ArrowDownRight, RefreshCw, BarChart2
} from 'lucide-react'
import { fetchMandiPrices } from './actions'

const QUICK_COMMODITIES = ['All', 'Tomato', 'Wheat', 'Onion', 'Potato', 'Rice', 'Cotton', 'Soyabean']

export default function MarketPage() {
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedState, setSelectedState] = useState('All')
  const [selectedCommodity, setSelectedCommodity] = useState('All')

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchMandiPrices()
      if (res.error && (!res.records || res.records.length === 0)) {
        setError(res.error)
      } else {
        setRecords(res.records || [])
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch market data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Extract unique states for filter dropdown
  const states = ['All', ...new Set(records.map((r: any) => r.state).filter(Boolean))].sort()

  // Filter records based on search, state, and commodity
  const filtered = records.filter((r: any) => {
    const matchesSearch =
      (r.commodity || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.market || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.district || '').toLowerCase().includes(searchTerm.toLowerCase())

    const matchesState = selectedState === 'All' || r.state === selectedState

    const matchesCommodity =
      selectedCommodity === 'All' ||
      (r.commodity || '').toLowerCase() === selectedCommodity.toLowerCase()

    return matchesSearch && matchesState && matchesCommodity
  })

  // Compute price statistics
  const prices = filtered.map((r: any) => parseInt(r.modal_price)).filter((p) => !isNaN(p) && p > 0)
  const highestPrice = prices.length > 0 ? Math.max(...prices) : 0
  const lowestPrice = prices.length > 0 ? Math.min(...prices) : 0
  const avgPrice = prices.length > 0 ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tighter text-white flex items-center gap-3">
            <TrendingUp className="w-8 sm:w-10 h-8 sm:h-10 text-cyan-400" />
            Market Intelligence
          </h1>
          <p className="text-slate-400 mt-1 text-sm sm:text-base font-light">
            Real-time APMC commodity prices from 7,000+ mandis across India (via Agmarknet / data.gov.in).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-1.5 bg-cyan-500/10 border border-cyan-500/20 rounded-full w-fit">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
            </span>
            <span className="text-xs font-semibold text-cyan-400">Live Mandi Feed</span>
          </div>

          <button
            onClick={loadData}
            className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.08] transition-all"
            title="Refresh Prices"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-1">Highest Modal Rate</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-bold text-white font-mono flex items-center">
              <IndianRupee className="w-5 h-5 text-emerald-400" />
              {highestPrice.toLocaleString('en-IN')}
            </p>
            <span className="text-xs text-slate-500">/ quintal</span>
          </div>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-1">Average Market Price</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-bold text-cyan-400 font-mono flex items-center">
              <IndianRupee className="w-5 h-5 text-cyan-400" />
              {avgPrice.toLocaleString('en-IN')}
            </p>
            <span className="text-xs text-slate-500">/ quintal</span>
          </div>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-5">
          <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-1">Active Mandi Records</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-bold text-emerald-400 font-mono">
              {filtered.length} <span className="text-xs text-slate-400 font-normal">of {records.length}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search commodity (e.g. Tomato, Cotton) or mandi name..."
              className="input-farm pl-11"
            />
          </div>

          <div className="w-full sm:w-60">
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="input-farm select-farm"
            >
              {states.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All States' : st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Commodity Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="text-[var(--color-text-muted)] uppercase font-bold tracking-wider text-[10px] shrink-0 mr-1">
            Quick Filter:
          </span>
          {QUICK_COMMODITIES.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCommodity(c)}
              className={`px-3 py-1.5 rounded-full font-medium transition-all shrink-0 ${
                selectedCommodity === c
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Table Results */}
      {error && records.length === 0 ? (
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-3xl p-8 flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-red-900 dark:text-red-200 font-semibold">Government API Notice</p>
            <p className="text-red-700 dark:text-red-400 text-sm mt-1">{error}</p>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-3xl p-12 text-center shadow-xs">
          <p className="text-[var(--color-text-primary)] font-semibold text-lg">No commodities matching your search</p>
          <p className="text-[var(--color-text-muted)] text-sm mt-1">Try resetting the state filter or search query</p>
        </div>
      ) : (
        <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-secondary)]/50">
                  {['Commodity', 'Variety', 'Market (Mandi)', 'District', 'State', 'Min (₹)', 'Max (₹)', 'Modal Price'].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-6 py-4 text-left text-[11px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r: any, i: number) => {
                  const modalNum = parseInt(r.modal_price) || 0
                  return (
                    <tr
                      key={i}
                      className="border-b border-[var(--color-border)] hover:bg-[var(--color-bg-card-hover)] transition-colors"
                    >
                      <td className="px-6 py-4 font-bold text-[var(--color-text-primary)] flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-600" />
                        {r.commodity}
                      </td>
                      <td className="px-6 py-4 text-[var(--color-text-muted)]">{r.variety || 'Standard'}</td>
                      <td className="px-6 py-4 text-[var(--color-text-primary)] font-medium">{r.market}</td>
                      <td className="px-6 py-4 text-[var(--color-text-muted)]">{r.district}</td>
                      <td className="px-6 py-4 text-[var(--color-text-muted)]">{r.state}</td>
                      <td className="px-6 py-4 text-[var(--color-text-muted)] font-mono">
                        {r.min_price ? `₹${parseInt(r.min_price).toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="px-6 py-4 text-[var(--color-text-muted)] font-mono">
                        {r.max_price ? `₹${parseInt(r.max_price).toLocaleString('en-IN')}` : '—'}
                      </td>
                      <td className="px-6 py-4 font-mono">
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 font-bold">
                          <IndianRupee className="w-3.5 h-3.5" />
                          {modalNum.toLocaleString('en-IN')}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
