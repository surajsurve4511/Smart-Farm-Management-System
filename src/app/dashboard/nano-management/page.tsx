'use client'

import { useState } from 'react'
import { Microscope, Target, Activity, Zap, Dna, ShieldAlert } from 'lucide-react'

const NANO_DEPLOYMENTS = [
  {
    id: 'ND-7731',
    type: 'Carbon Nanotube (CNT) NPK Matrix',
    target: 'Root System',
    plot: 'Sector Alpha',
    status: 'active',
    absorptionRate: 94.2,
    cellularIntegrity: 98,
    timeActive: '12h 45m',
  },
  {
    id: 'ND-7732',
    type: 'mRNA Pest Resistance Payload',
    target: 'Leaf Cuticles',
    plot: 'Sector Beta',
    status: 'monitoring',
    absorptionRate: 88.5,
    cellularIntegrity: 100,
    timeActive: '4d 02h',
  },
  {
    id: 'ND-7733',
    type: 'Silica Nanoparticle Drought Shield',
    target: 'Stomata',
    plot: 'Sector Gamma',
    status: 'completed',
    absorptionRate: 99.1,
    cellularIntegrity: 97,
    timeActive: '14d 00h',
  },
]

export default function NanoManagementPage() {
  const [selectedPayload, setSelectedPayload] = useState(NANO_DEPLOYMENTS[0])

  return (
    <div className="space-y-8 animate-fade-in-up">
      <header>
        <p className="eyebrow">TARGETED NANO-CARRIERS &amp; PAYLOADS</p>
        <h1>Nano-Management<span className="purple-text">.</span></h1>
        <p style={{ maxWidth: 660, lineHeight: 1.8, fontSize: 13, color: 'var(--muted)' }}>
          Monitor cellular-level payload delivery and smart nanocarrier absorption rates via hyperspectral drone integration.
        </p>
      </header>

      {/* Top Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="stat-card tone-lilac">
          <div className="stat-top">
            <span>Global Absorption Rate</span>
            <Activity size={18} />
          </div>
          <strong>93.9%</strong>
          <div className="stat-bottom">
            <span>+2.4% vs traditional methods</span>
          </div>
        </div>
        <div className="stat-card tone-mint">
          <div className="stat-top">
            <span>Active Nanocarriers</span>
            <Zap size={18} />
          </div>
          <strong>2.4B</strong>
          <div className="stat-bottom">
            <span>Currently deployed across 3 plots</span>
          </div>
        </div>
        <div className="stat-card tone-peach">
          <div className="stat-top">
            <span>Cellular Toxicity Alert</span>
            <ShieldAlert size={18} />
          </div>
          <strong>0.0%</strong>
          <div className="stat-bottom">
            <span>Zero crop damage detected</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Payload List */}
        <div className="lg:col-span-4 space-y-4">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-purple-500" />
            Active Deployments
          </h3>
          {NANO_DEPLOYMENTS.map(deploy => (
            <button
              key={deploy.id}
              onClick={() => setSelectedPayload(deploy)}
              className={`w-full text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                selectedPayload.id === deploy.id 
                  ? 'farm-card ring-2 ring-[var(--purple)] border-[var(--purple)]' 
                  : 'farm-card hover:border-[var(--color-border-hover)]'
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-mono font-bold" style={{ color: 'var(--muted)' }}>{deploy.id}</span>
                <span className={`badge ${
                  deploy.status === 'active' ? 'badge-emerald' :
                  deploy.status === 'monitoring' ? 'badge-blue' :
                  'badge-amber'
                }`}>
                  {deploy.status}
                </span>
              </div>
              <h4 className="font-bold text-sm">{deploy.type}</h4>
              <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>Plot: {deploy.plot}</p>
            </button>
          ))}
        </div>

        {/* Payload Detail & Hyperspectral View */}
        <div className="lg:col-span-8">
          <div className="panel p-6 sm:p-8 h-full flex flex-col">
            
            <div className="flex flex-wrap justify-between items-start gap-4 mb-8 pb-4 border-b border-[var(--line)]">
              <div>
                <h2 className="text-2xl font-bold">{selectedPayload.type}</h2>
                <p className="text-xs mt-1.5 flex items-center gap-2" style={{ color: 'var(--muted)' }}>
                  <span className="font-mono text-purple-600 dark:text-purple-400 font-semibold">{selectedPayload.id}</span>
                  <span>•</span>
                  <span>Target: {selectedPayload.target}</span>
                  <span>•</span>
                  <span>Active: {selectedPayload.timeActive}</span>
                </p>
              </div>
              <button className="btn-primary">
                Modify Payload
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
              <div className="farm-inset p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-emerald-500" />
                  <h4 className="eyebrow">Cellular Absorption</h4>
                </div>
                <p className="text-3xl font-bold font-mono">{selectedPayload.absorptionRate}%</p>
                <div className="w-full bg-[var(--line)] h-2 rounded-full mt-3 overflow-hidden">
                  <div className="bg-emerald-500 h-full transition-all" style={{ width: `${selectedPayload.absorptionRate}%` }} />
                </div>
              </div>

              <div className="farm-inset p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Dna className="w-4 h-4 text-sky-500" />
                  <h4 className="eyebrow">Plant Integrity</h4>
                </div>
                <p className="text-3xl font-bold font-mono">{selectedPayload.cellularIntegrity}%</p>
                <div className="w-full bg-[var(--line)] h-2 rounded-full mt-3 overflow-hidden">
                  <div className="bg-sky-500 h-full transition-all" style={{ width: `${selectedPayload.cellularIntegrity}%` }} />
                </div>
              </div>
            </div>

            {/* Hyperspectral Visualization Panel */}
            <div className="flex-1 min-h-[220px] farm-inset p-6 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 flex items-center justify-center mb-3">
                <Microscope className="w-6 h-6 animate-pulse" />
              </div>
              <h4 className="text-sm font-bold">Hyperspectral Drone Feed Active</h4>
              <p className="text-xs max-w-sm mt-1" style={{ color: 'var(--muted)' }}>
                Scanning cellular matrix for {selectedPayload.target} in {selectedPayload.plot}. Spectrum integrity nominal.
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

