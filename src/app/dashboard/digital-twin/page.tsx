'use client'

import { useState } from 'react'
import { Hexagon, Play, Loader2, ThermometerSun, TestTube2, BugOff, CloudRain, Activity, Layers } from 'lucide-react'
import { runDigitalTwinSimulation, SimulationParams, SimulationResult } from '@/lib/simulation/physics-engine'

export default function DigitalTwinPage() {
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<SimulationResult[]>([])
  
  const [params, setParams] = useState<SimulationParams>({
    farmName: 'Sector Alpha',
    plotAreaAcres: 12,
    currentCrop: 'Wheat (High-Yield Variant)',
    cropStage: 'Vegetative',
    currentSoilMoisture: 45,
    scenario: 'nano_fertilizer',
    daysToSimulate: 14,
    nanoFertilizerType: 'Carbon Nanotube NPK Matrix',
  })

  async function handleSimulate() {
    setLoading(true)
    setResults([])
    try {
      const simResults = await runDigitalTwinSimulation(params)
      setResults(simResults)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const getScenarioIcon = (scenario: string) => {
    switch (scenario) {
      case 'drought': return <ThermometerSun className="w-5 h-5 text-amber-500" />
      case 'nano_fertilizer': return <TestTube2 className="w-5 h-5 text-purple-500" />
      case 'pest_infestation': return <BugOff className="w-5 h-5 text-red-500" />
      case 'optimal_weather': return <CloudRain className="w-5 h-5 text-sky-500" />
      default: return <Activity className="w-5 h-5 text-emerald-500" />
    }
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <header>
        <p className="eyebrow">PHYSICS SIMULATION &amp; MODELING</p>
        <h1>Digital Twin Engine<span className="purple-text">.</span></h1>
        <p style={{ maxWidth: 660, lineHeight: 1.8, fontSize: 13, color: 'var(--muted)' }}>
          Run &ldquo;what-if&rdquo; physics simulations before applying treatments in the field to predict crop vigor and soil moisture.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Configuration */}
        <div className="lg:col-span-4 space-y-6">
          <div className="panel p-6">
            <h3 className="font-bold mb-6 flex items-center gap-2">
              <Layers className="w-5 h-5 text-purple-500" />
              Simulation Parameters
            </h3>

            <div className="space-y-4">
              <div>
                <label className="eyebrow mb-2 block">Scenario</label>
                <select 
                  className="input-farm select-farm"
                  value={params.scenario}
                  onChange={e => setParams(p => ({ ...p, scenario: e.target.value as any }))}
                >
                  <option value="drought">Extreme Drought Simulation</option>
                  <option value="nano_fertilizer">Targeted Nano-Fertilizer Delivery</option>
                  <option value="pest_infestation">Swarm Pest Infestation</option>
                  <option value="optimal_weather">Optimal Climate Baseline</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="eyebrow mb-2 block">Days</label>
                  <input type="number" className="input-farm" value={params.daysToSimulate} onChange={e => setParams(p => ({ ...p, daysToSimulate: parseInt(e.target.value) || 14 }))} />
                </div>
                <div>
                  <label className="eyebrow mb-2 block">Start Moisture %</label>
                  <input type="number" className="input-farm" value={params.currentSoilMoisture} onChange={e => setParams(p => ({ ...p, currentSoilMoisture: parseInt(e.target.value) || 45 }))} />
                </div>
              </div>

              {params.scenario === 'nano_fertilizer' && (
                <div>
                  <label className="eyebrow mb-2 block">Nano Payload Type</label>
                  <input type="text" className="input-farm" value={params.nanoFertilizerType} onChange={e => setParams(p => ({ ...p, nanoFertilizerType: e.target.value }))} />
                </div>
              )}

              <button 
                onClick={handleSimulate}
                disabled={loading}
                className="btn-primary w-full mt-4"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5 fill-current" />}
                {loading ? 'Simulating Matrix...' : 'Run Simulation'}
              </button>
            </div>
          </div>
        </div>

        {/* Main Display */}
        <div className="lg:col-span-8">
          <div className="panel p-6 sm:p-8 h-full flex flex-col relative overflow-hidden">
            {results.length === 0 && !loading && (
              <div className="workspace-empty flex-1 justify-center py-16">
                <div className="w-16 h-16 rounded-2xl bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 flex items-center justify-center mb-4">
                  <Hexagon className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold">Digital Twin Standby</h2>
                <p className="max-w-md">Configure parameters on the left and execute a simulation to predict the physical state of your farm.</p>
              </div>
            )}

            {loading && (
              <div className="flex-1 flex flex-col items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-600 animate-spin mb-4" />
                <p className="eyebrow text-center">Calculating Physics Matrices...</p>
              </div>
            )}

            {results.length > 0 && !loading && (
              <div className="flex-1 flex flex-col h-full">
                <div className="flex items-center justify-between mb-8 pb-4 border-b border-[var(--line)]">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 farm-inset rounded-xl">
                      {getScenarioIcon(params.scenario)}
                    </div>
                    <div>
                      <h2 className="text-lg font-bold capitalize">{params.scenario.replace('_', ' ')} Forecast</h2>
                      <p className="text-xs" style={{ color: 'var(--muted)' }}>3D Physics Engine prediction over {params.daysToSimulate} days</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="eyebrow">End State Health</p>
                    <p className={`text-3xl font-black font-mono ${results[results.length-1].healthScore < 50 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {results[results.length-1].healthScore}%
                    </p>
                  </div>
                </div>

                {/* Graph Visualization */}
                <div className="relative h-64 border-b border-l border-[var(--line)] mb-8 flex items-end px-2 pt-4">
                  {results.map((r) => (
                    <div key={r.day} className="flex-1 flex flex-col items-center group relative h-full justify-end">
                      {/* Health Bar */}
                      <div 
                        className={`w-full max-w-[1rem] rounded-t-sm transition-all duration-300 ${r.healthScore < 50 ? 'bg-red-500/60 hover:bg-red-500' : 'bg-emerald-500/60 hover:bg-emerald-500'}`}
                        style={{ height: `${r.healthScore}%` }}
                      />
                      
                      {/* Moisture Indicator Dot */}
                      <div 
                        className="absolute w-2 h-2 rounded-full bg-sky-500 shadow-sm"
                        style={{ bottom: `${r.soilMoisture}%`, left: '50%', transform: 'translateX(-50%)' }}
                      />

                      {/* Tooltip */}
                      <div className="opacity-0 group-hover:opacity-100 absolute bottom-full mb-2 farm-card p-3 text-xs w-48 z-20 pointer-events-none transition-opacity shadow-lg">
                        <p className="font-bold mb-1">Day {r.day}</p>
                        <p className="text-emerald-600 dark:text-emerald-400 flex justify-between">Health: <span>{r.healthScore}%</span></p>
                        <p className="text-sky-600 dark:text-sky-400 flex justify-between">Moisture: <span>{r.soilMoisture}%</span></p>
                        <p className="text-purple-600 dark:text-purple-400 flex justify-between">Biomass: <span>{r.biomassIndex}</span></p>
                      </div>

                      {/* X-Axis Label */}
                      <p className="text-[10px] mt-2 font-mono" style={{ color: 'var(--muted)' }}>D{r.day}</p>
                    </div>
                  ))}
                  
                  {/* Y-Axis Labels */}
                  <div className="absolute top-0 -left-8 text-[10px] font-mono" style={{ color: 'var(--muted)' }}>100</div>
                  <div className="absolute top-1/2 -translate-y-1/2 -left-8 text-[10px] font-mono" style={{ color: 'var(--muted)' }}>50</div>
                  <div className="absolute bottom-0 -left-8 text-[10px] font-mono" style={{ color: 'var(--muted)' }}>0</div>
                </div>

                {/* Event Log */}
                <div className="farm-inset p-5 flex-1 overflow-y-auto max-h-60">
                  <h4 className="eyebrow mb-3">Simulation Event Log</h4>
                  <div className="space-y-3">
                    {results.flatMap(r => r.events.map((e, i) => ({ day: r.day, text: e, id: `${r.day}-${i}` }))).length === 0 ? (
                      <p className="text-sm" style={{ color: 'var(--muted)' }}>No significant physical deviations detected during simulation timeline.</p>
                    ) : (
                      results.flatMap(r => r.events.map((e, i) => ({ day: r.day, text: e, id: `${r.day}-${i}` }))).map(event => (
                        <div key={event.id} className="flex gap-4 items-start">
                          <span className="text-purple-600 dark:text-purple-400 font-mono text-xs font-semibold py-0.5">DAY_{String(event.day).padStart(2, '0')}</span>
                          <span className="text-sm">{event.text}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
