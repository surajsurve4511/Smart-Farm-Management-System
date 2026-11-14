'use client'

import { useState, useEffect } from 'react'
import { Landmark, ExternalLink, CheckCircle, XCircle } from 'lucide-react'
import { SCHEME_CATEGORIES } from '@/lib/constants'
import { getSchemes } from './actions'

export default function SchemesPage() {
  const [schemes, setSchemes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try { setSchemes(await getSchemes()) } catch { /* empty */ }
    setLoading(false)
  }

  const filtered = filter === 'all' ? schemes : schemes.filter(s => s.category === filter)

  const TYPE_COLORS: Record<string, string> = {
    subsidy: 'emerald', loan: 'blue', insurance: 'purple',
    training: 'cyan', equipment: 'amber', market_access: 'emerald',
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in-up">
        <div className="skeleton h-12 w-1/3 rounded-xl" />
        <div className="flex gap-2">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton h-9 w-24 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton h-48 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <header>
        <p className="eyebrow">GOVERNMENT &amp; INSTITUTIONAL SUPPORT</p>
        <h1>Government &amp; Private Schemes<span className="purple-text">.</span></h1>
        <p style={{ maxWidth: 660, lineHeight: 1.8, fontSize: 13, color: 'var(--muted)' }}>
          AI-matched agricultural subsidies, credit programs, and allied sector schemes calibrated to your landholding and crops.
        </p>
      </header>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <button 
          onClick={() => setFilter('all')} 
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            filter === 'all' 
              ? 'bg-[var(--purple)] text-white shadow-sm' 
              : 'farm-card hover:border-[var(--color-border-hover)]'
          }`}
        >
          All ({schemes.length})
        </button>
        {SCHEME_CATEGORIES.map((c: any) => {
          const count = schemes.filter(s => s.category === c.value).length
          return (
            <button 
              key={c.value} 
              onClick={() => setFilter(c.value)} 
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filter === c.value 
                  ? 'bg-[var(--purple)] text-white shadow-sm' 
                  : 'farm-card hover:border-[var(--color-border-hover)]'
              }`}
            >
              {c.label} ({count})
            </button>
          )
        })}
      </div>

      {/* Scheme Cards */}
      {filtered.length === 0 ? (
        <div className="workspace-empty py-16">
          <div className="w-16 h-16 rounded-2xl bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 flex items-center justify-center mb-3">
            <Landmark className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold">No schemes found</h2>
          <p>Try selecting a different category filter or clear your selection.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((scheme: any) => (
            <div key={scheme.id} className="farm-card p-6 flex flex-col justify-between transition-all group">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="text-base font-bold">{scheme.title}</h3>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{scheme.provider}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0 flex-wrap justify-end">
                    <span className={`badge badge-${TYPE_COLORS[scheme.category] || 'emerald'}`}>
                      {scheme.category?.replace('_', ' ')}
                    </span>
                    {scheme.is_eligible !== undefined && (
                      <span className={`badge ${scheme.is_eligible ? 'badge-emerald' : 'badge-red'}`}>
                        {scheme.is_eligible ? (
                          <><CheckCircle className="w-3 h-3 inline mr-1" />Eligible</>
                        ) : (
                          <><XCircle className="w-3 h-3 inline mr-1" />Not Eligible</>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--muted)' }}>{scheme.description}</p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-[var(--line)] mt-2">
                <div className="badge badge-emerald py-1 px-3 text-xs">
                  {scheme.benefit_amount}
                </div>
                {scheme.application_url && (
                  <a href={scheme.application_url} target="_blank" rel="noopener noreferrer" className="text-link text-xs">
                    Apply <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

