'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Sprout,
  Flower2,
  TreePine,
  Tractor,
  PawPrint,
  Layers,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react'
import {
  PERSONA_DEFINITIONS,
  DEFAULT_PERSONA_MODULES,
  ALL_MODULES,
  type OperationalPersona,
} from '@/lib/navigation'
import { getOnboardingStateAction, completeOnboardingAction } from './actions'

const PERSONA_ICONS: Record<OperationalPersona, React.ElementType> = {
  personal_plants: Flower2,
  homestead_garden: Sprout,
  commercial_nursery: TreePine,
  broadacre_crops: Tractor,
  animal_husbandry: PawPrint,
  mixed_operations: Layers,
}

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [selectedPersona, setSelectedPersona] = useState<OperationalPersona>('personal_plants')
  const [operationName, setOperationName] = useState('')
  const [operationScale, setOperationScale] = useState('')
  const [primaryFocus, setPrimaryFocus] = useState('')
  const [seedName, setSeedName] = useState('')
  const [seedDetail, setSeedDetail] = useState('')
  const [enabledModules, setEnabledModules] = useState<string[]>([])

  useEffect(() => {
    async function loadState() {
      try {
        // Check for persona query parameter from landing page or signup
        const queryParams = new URLSearchParams(window.location.search)
        const personaParam = queryParams.get('persona') as OperationalPersona | null
        const validPersonas: OperationalPersona[] = [
          'personal_plants',
          'homestead_garden',
          'commercial_nursery',
          'broadacre_crops',
          'animal_husbandry',
          'mixed_operations',
        ]
        if (personaParam && validPersonas.includes(personaParam)) {
          setSelectedPersona(personaParam)
        }

        const state = await getOnboardingStateAction()
        if (state.authenticated && state.onboardingCompleted) {
          // If already completed, initialize with their settings
          if (state.persona) setSelectedPersona(state.persona)
          if (state.settings) {
            setOperationName(state.settings.operation_name || '')
            setOperationScale(state.settings.operation_scale || '')
            setPrimaryFocus(state.settings.primary_focus || '')
            if (Array.isArray(state.settings.enabled_modules)) {
              setEnabledModules(state.settings.enabled_modules)
            }
          }
        }
      } catch (err) {
        console.error('Failed to load onboarding state:', err)
      } finally {
        setLoading(false)
      }
    }
    loadState()
  }, [])

  // Sync default modules when persona changes
  useEffect(() => {
    setEnabledModules(DEFAULT_PERSONA_MODULES[selectedPersona] || [])
  }, [selectedPersona])

  async function handleFinish() {
    setSubmitting(true)
    setError(null)
    try {
      const res = await completeOnboardingAction({
        persona: selectedPersona,
        operationName: operationName || PERSONA_DEFINITIONS[selectedPersona].title,
        operationScale,
        primaryFocus,
        enabledModules,
        initialSeed: seedName ? { name: seedName, detail: seedDetail } : undefined,
      })

      if (res.error) {
        setError(res.error)
      } else {
        window.location.href = '/dashboard'
      }
    } catch {
      setError('Connection error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--page)', color: 'var(--ink)' }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-purple-600" size={32} />
          <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading your orientation experience…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 md:p-8" style={{ backgroundColor: 'var(--page)', color: 'var(--ink)' }}>
      {/* Header */}
      <header className="max-w-4xl mx-auto w-full pt-4 pb-6 flex items-center justify-between border-b border-[var(--line)]">
        <div className="flex items-center gap-3">
          <div className="brand-mark shrink-0">
            <Sprout size={22} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">farm<span className="brand-os">os</span><span className="brand-dot">.</span></h1>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Orientation &amp; Operational Calibration</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {[1, 2, 3].map(i => (
            <div
              key={i}
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                step === i
                  ? 'bg-[var(--purple)] text-white shadow-sm'
                  : step > i
                  ? 'bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                  : 'farm-inset text-[var(--muted)] border border-[var(--line)]'
              }`}
            >
              {step > i ? '✓' : i}
            </div>
          ))}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto w-full my-auto py-8">
        {error && (
          <div className="auth-error mb-6" role="alert">
            {error}
          </div>
        )}

        {/* STEP 1: Persona Selection */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <span className="eyebrow">STEP 1 OF 3</span>
              <h2 className="text-2xl md:text-3xl font-bold mt-1">What describes your growing space<span className="purple-text">?</span></h2>
              <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                We’ll tailor your tools, analytics, and recommendations so you only see what matters.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(Object.keys(PERSONA_DEFINITIONS) as OperationalPersona[]).map(key => {
                const def = PERSONA_DEFINITIONS[key]
                const Icon = PERSONA_ICONS[key]
                const isSelected = selectedPersona === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedPersona(key)}
                    className={`text-left p-5 rounded-2xl border transition-all flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'farm-card ring-2 ring-[var(--purple)] border-[var(--purple)] shadow-md'
                        : 'farm-card hover:border-[var(--color-border-hover)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            isSelected
                              ? 'bg-[var(--purple)] text-white'
                              : 'farm-inset text-[var(--muted)]'
                          }`}
                        >
                          <Icon size={20} />
                        </div>
                        {isSelected && <CheckCircle2 className="text-purple-600 dark:text-purple-400" size={20} />}
                      </div>
                      <h3 className="font-bold text-base">{def.title}</h3>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>{def.subtitle}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[var(--line)]">
                      <span className="badge badge-purple text-[11px]">
                        {def.scale}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* STEP 2: Operation Details */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <span className="eyebrow">STEP 2 OF 3</span>
              <h2 className="text-2xl md:text-3xl font-bold mt-1">Tell us about your setup<span className="purple-text">.</span></h2>
              <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                Help us calibrate your initial workspace parameters.
              </p>
            </div>

            <div className="panel p-6 space-y-5">
              <div>
                <label className="eyebrow mb-1.5 block">
                  Name for your operation
                </label>
                <input
                  type="text"
                  value={operationName}
                  onChange={e => setOperationName(e.target.value)}
                  placeholder={
                    selectedPersona === 'personal_plants'
                      ? 'e.g. My Balcony Oasis'
                      : selectedPersona === 'commercial_nursery'
                      ? 'e.g. Green Valley Greenhouse'
                      : 'e.g. Sunrise Farm'
                  }
                  className="input-farm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="eyebrow mb-1.5 block">
                    Estimated scale / units
                  </label>
                  <input
                    type="text"
                    value={operationScale}
                    onChange={e => setOperationScale(e.target.value)}
                    placeholder={
                      selectedPersona === 'personal_plants'
                        ? 'e.g. 15 pots'
                        : selectedPersona === 'homestead_garden'
                        ? 'e.g. 6 raised beds'
                        : 'e.g. 25 acres'
                    }
                    className="input-farm"
                  />
                </div>
                <div>
                  <label className="eyebrow mb-1.5 block">
                    Primary focus / varieties
                  </label>
                  <input
                    type="text"
                    value={primaryFocus}
                    onChange={e => setPrimaryFocus(e.target.value)}
                    placeholder={
                      selectedPersona === 'personal_plants'
                        ? 'e.g. Houseplants & herbs'
                        : selectedPersona === 'animal_husbandry'
                        ? 'e.g. Dairy cattle & poultry'
                        : 'e.g. Heirloom vegetables'
                    }
                    className="input-farm"
                  />
                </div>
              </div>

              {/* Seed Entity Provisioning */}
              <div className="pt-4 border-t border-[var(--line)]">
                <h4 className="eyebrow mb-2">
                  First specimen or section (optional)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={seedName}
                    onChange={e => setSeedName(e.target.value)}
                    placeholder={
                      selectedPersona === 'personal_plants'
                        ? 'e.g. Monstera Deliciosa'
                        : selectedPersona === 'homestead_garden'
                        ? 'e.g. North Raised Bed 1'
                        : 'e.g. Primary Sector Alpha'
                    }
                    className="input-farm"
                  />
                  <input
                    type="text"
                    value={seedDetail}
                    onChange={e => setSeedDetail(e.target.value)}
                    placeholder={
                      selectedPersona === 'personal_plants'
                        ? 'e.g. Living room window'
                        : 'e.g. Tomatoes & Basil'
                    }
                    className="input-farm"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Review & Module Customization */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <span className="eyebrow">STEP 3 OF 3</span>
              <h2 className="text-2xl md:text-3xl font-bold mt-1">Review your tailored workspace<span className="purple-text">.</span></h2>
              <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                Here are the modules configured for your operational scale. You can toggle any tool at any time.
              </p>
            </div>

            {/* Persona Summary Banner */}
            <div className="farm-card p-5 flex items-center justify-between" style={{ background: 'var(--color-accent-subtle)', borderColor: 'var(--color-border-accent)' }}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[var(--purple)] text-white flex items-center justify-center font-bold">
                  {React.createElement(PERSONA_ICONS[selectedPersona], { size: 24 })}
                </div>
                <div>
                  <h3 className="font-bold text-lg">
                    {operationName || PERSONA_DEFINITIONS[selectedPersona].title}
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--purple)' }}>
                    {PERSONA_DEFINITIONS[selectedPersona].scale} • {primaryFocus || 'Multi-focus'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-bold hover:underline cursor-pointer"
                style={{ color: 'var(--purple)' }}
              >
                Change persona
              </button>
            </div>

            {/* Module Entitlement List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="eyebrow flex items-center gap-1.5">
                  <SlidersHorizontal size={14} /> Active Workspace Tools
                </h4>
                <span className="text-xs" style={{ color: 'var(--muted)' }}>
                  {enabledModules.length} of {ALL_MODULES.length} tools active
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                {ALL_MODULES.map(mod => {
                  const isEnabled = enabledModules.includes(mod.id)
                  return (
                    <label
                      key={mod.id}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                        isEnabled
                          ? 'farm-card border-[var(--purple)]/40 shadow-xs'
                          : 'farm-inset opacity-60'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={e => {
                          if (e.target.checked) {
                            setEnabledModules([...enabledModules, mod.id])
                          } else {
                            setEnabledModules(enabledModules.filter(id => id !== mod.id))
                          }
                        }}
                        className="mt-0.5 rounded accent-[var(--purple)]"
                      />
                      <div>
                        <div className="text-sm font-semibold">{mod.label}</div>
                        <div className="text-xs leading-tight mt-0.5" style={{ color: 'var(--muted)' }}>
                          {mod.description}
                        </div>
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer Navigation Controls */}
      <footer className="max-w-4xl mx-auto w-full pt-6 pb-4 border-t border-[var(--line)] flex items-center justify-between">
        <div>
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((step - 1) as 1 | 2)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold hover:text-[var(--purple)] transition-colors cursor-pointer"
              style={{ color: 'var(--muted)' }}
            >
              <ArrowLeft size={16} /> Back
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 2 | 3)}
              className="button button-purple text-sm px-6 py-2.5"
            >
              Next <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              disabled={submitting}
              className="button button-purple text-sm px-6 py-2.5"
            >
              {submitting ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Finalizing Setup…
                </>
              ) : (
                <>
                  Launch Workspace <ArrowRight size={16} />
                </>
              )}
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}
