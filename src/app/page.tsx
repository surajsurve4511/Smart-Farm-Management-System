'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Flower2,
  Sprout,
  TreePine,
  Tractor,
  PawPrint,
  Layers,
  ArrowRight,
  ArrowUpRight,
  Check,
  ShieldCheck,
  ShieldAlert,
  Droplets,
  HeartPulse,
  Thermometer,
  Sparkles,
  MapPinned,
  CloudSun,
  NotebookPen,
  ChevronRight,
  Sliders,
  CheckCircle2,
} from 'lucide-react'
import { Brand } from '@/components/Brand'

interface DomainItem {
  id: string
  name: string
  shortLabel: string
  scale: string
  icon: React.ElementType
  color: string
  badgeColor: string
  headline: string
  problemSolved: string
  toolsCount: number
  tools: string[]
  previewCard: {
    title: string
    subtitle: string
    metricTitle: string
    metricValue: string
    statusBadge: string
    alertText?: string
  }
}

const DOMAINS: DomainItem[] = [
  {
    id: 'personal_plants',
    name: 'Personal Plants & Balcony Flora',
    shortLabel: 'Potted Flora',
    scale: '1 to 30 Pots · Indoor Containers',
    icon: Flower2,
    color: 'emerald',
    badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    headline: 'Eliminate Overwatering & Root Rot in Potted Plants',
    problemSolved:
      'Over 80% of indoor houseplants perish from uncoordinated watering schedules. Smart Farm OS tracks container volumes, light exposure, and gives you a single-tap "Watered Today" log with automated hydration countdowns.',
    toolsCount: 4,
    tools: ['Potted Flora Ledger', '1-Tap Hydration Log', 'AI Botanical Doctor', 'Local Micro-Weather'],
    previewCard: {
      title: 'Fiddle Leaf Fig (Monstera Deliciosa)',
      subtitle: 'Living Room · 8" Terracotta Pot · Bright Indirect Sun',
      metricTitle: 'Hydration Schedule',
      metricValue: 'Every 7 Days',
      statusBadge: 'Hydrated Today · Thriving',
      alertText: 'Soil moisture optimal. Next hydration due in 6 days.',
    },
  },
  {
    id: 'homestead_garden',
    name: 'Homestead & Urban Raised Beds',
    shortLabel: 'Homestead Beds',
    scale: '0.1 to 2 Acres · Backyard Plots',
    icon: Sprout,
    color: 'teal',
    badgeColor: 'bg-teal-500/10 text-teal-400 border-teal-500/30',
    headline: 'Maximize Yield with Living Companion Planting & Allelopathy Defense',
    problemSolved:
      'Antagonistic crop pairings stunt garden productivity. Our built-in polyculture matrix computes biological synergies (e.g. Tomato + Basil +20 bonus) and warns against allelopathic root exudates (e.g. Fennel stunting Solanaceae -45 penalty).',
    toolsCount: 6,
    tools: ['Raised Beds Designer', 'Companion Matrix', 'Soil Blend Tracker', 'Crop Rotation', 'AI Agronomist', 'Weather Station'],
    previewCard: {
      title: 'Bed #2: Kitchen Garden Permaculture',
      subtitle: '8ft x 4ft Raised Bed · Living Vermicompost Soil',
      metricTitle: 'Synergy Score',
      metricValue: '+20 Synergy Bonus',
      statusBadge: 'Optimal Polyculture',
      alertText: 'Tomato + Basil pairing active: Enhanced pest deterrence & root vigor.',
    },
  },
  {
    id: 'commercial_nursery',
    name: 'Commercial Hi-Tech Nurseries',
    shortLabel: 'Commercial Nursery',
    scale: '1,000 to 500,000 Seedlings · Plug Trays',
    icon: TreePine,
    color: 'cyan',
    badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    headline: 'Slash Damping-Off Mortality with Live VPD Climate Physics',
    problemSolved:
      'Seedling losses cost nurseries thousands per cycle. Track propagation batches across Sowing, Germination, Hardening, and Dispatch, paired with a psychrometric Vapor Pressure Deficit (VPD) calculator calculating leaf transpiration zones.',
    toolsCount: 7,
    tools: ['Plug-Tray Propagation', 'Batch Stage Progressor', 'VPD Physics Engine', 'Nursery Stock Inventory', 'Dispatch Scheduler', 'AI Diagnostics', 'Weather Alerts'],
    previewCard: {
      title: 'Batch TOM-2026-F1 (Tomato Hybrid)',
      subtitle: '50 Trays · 104-Cell Trays (5,200 Total Seedlings)',
      metricTitle: 'VPD Target',
      metricValue: '0.98 kPa (Healthy Transpiration)',
      statusBadge: 'Phase: Germination',
      alertText: 'Germination rate 94%. Hardening scheduled in 8 days.',
    },
  },
  {
    id: 'broadacre_crops',
    name: 'Dedicated Broadacre Crop Farms',
    shortLabel: 'Broadacre Crops',
    scale: '10 to 5,000+ Acres · Open Fields',
    icon: Tractor,
    color: 'amber',
    badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    headline: 'Block Agrochemical Scorch with CIB&RC Pre-Spray Safety Audits',
    problemSolved:
      'Improper tank mixing causes alkaline hydrolysis and permanent crop foliage burn. Our CIB&RC safety engine audits planned chemical tank mixes, immediately blocking incompatible fungicides and organophosphates before spray tanks are filled.',
    toolsCount: 11,
    tools: ['Cadastral Plot Mapping', 'CIB&RC Pre-Spray Safety', 'Daily Spray Log', 'NDVI Yield Forecast', 'Mandi Market Prices', 'Government Schemes', 'Private Local RAG', 'Inventory'],
    previewCard: {
      title: 'Sector Alpha - Wheat & Tomato Plots',
      subtitle: '15.5 Acres · Drip Irrigated Black Cotton Regur Soil',
      metricTitle: 'Pre-Spray Safety',
      metricValue: 'CIB&RC Verified',
      statusBadge: 'Active Field Cycle',
      alertText: 'Chemical tank mix audited: Zero phytotoxicity conflicts detected.',
    },
  },
  {
    id: 'animal_husbandry',
    name: 'Animal Husbandry & Dairy Herds',
    shortLabel: 'Livestock & Dairy',
    scale: '5 to 1,000+ Head · Cattle, Poultry & Aqua',
    icon: PawPrint,
    color: 'rose',
    badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    headline: 'Guarantee Food Safety with Automated Drug Withdrawal Quarantine',
    problemSolved:
      'Selling milk or meat with antibiotic residue violates FSSAI and FDA food safety laws. When veterinary treatments are logged, Smart Farm OS automatically sets consumable yield to zero and enforces a strict drug withdrawal quarantine.',
    toolsCount: 8,
    tools: ['Livestock Herd Ledger', 'FSSAI Drug Quarantine', 'Daily Milk Log', 'Veterinary Treatment Log', 'Feed & Input Inventory', 'Herd Valuation', 'Market Rates', 'AI Vet Assistant'],
    previewCard: {
      title: 'Gir / Desi Dairy Cow #104',
      subtitle: 'Mastitis Treatment · Ceftiofur Antibiotic 20ml IM',
      metricTitle: 'Consumable Yield',
      metricValue: '0 L / Day (Quarantined)',
      statusBadge: 'FSSAI Drug Withdrawal Active',
      alertText: 'Mandatory Food Safety Quarantine active for 5 days. Milk sale prohibited.',
    },
  },
  {
    id: 'mixed_operations',
    name: 'Integrated Mixed Farm Estates',
    shortLabel: 'Mixed Operations',
    scale: 'Integrated Farming · Crops + Livestock + Nursery',
    icon: Layers,
    color: 'purple',
    badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    headline: 'Unify Agronomy, Nursery, and Livestock in One Master Command Center',
    problemSolved:
      'Modern diversified farms operate across multiple sectors. Activate all 13 modules simultaneously to track open-field plots, seedling nursery benches, companion raised beds, and dairy herds under one unified interface.',
    toolsCount: 13,
    tools: ['All 13 Modules Enabled', 'Cadastral Plots', 'Nursery Batches', 'Livestock Ledger', 'Companion Matrix', 'CIB&RC Pre-Spray', 'FSSAI Quarantine', 'Mandi Prices'],
    previewCard: {
      title: 'Sahyadri Agro Estate (Integrated)',
      subtitle: '15.5 Acres Crops · 22 Head Livestock · 50 Tray Nursery',
      metricTitle: 'System Status',
      metricValue: '13 Modules Active',
      statusBadge: 'All Domains Operational',
      alertText: 'Cross-domain telemetry synchronized across botany and animal health.',
    },
  },
]

export default function LandingPage() {
  const [activeDomainId, setActiveDomainId] = useState<string>('personal_plants')
  const activeDomain = DOMAINS.find(d => d.id === activeDomainId) || DOMAINS[0]
  const IconComponent = activeDomain.icon

  return (
    <div className="marketing-page bg-slate-950 text-slate-100 min-h-screen selection:bg-emerald-500 selection:text-slate-950">
      <a href="#main" className="skip-link">Skip to content</a>

      {/* Main Navbar */}
      <header className="marketing-nav border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <Brand />
        <nav aria-label="Public navigation" className="flex items-center gap-6">
          <a href="#domains" className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors">
            Agricultural Domains
          </a>
          <a href="#compliance" className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors">
            Scientific Engines
          </a>
          <a href="#how-it-works" className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors">
            How It Works
          </a>
          <Link href="/login" className="marketing-login text-sm font-semibold text-slate-200 hover:text-white flex items-center gap-1">
            Sign In <ArrowUpRight size={15} />
          </Link>
          <Link
            href="/signup"
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-sm transition-all shadow-md shadow-emerald-500/20 flex items-center gap-2"
          >
            Get Started <ArrowRight size={16} />
          </Link>
        </nav>
      </header>

      <main id="main">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-12 pb-20 px-6 max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              <Sparkles size={14} /> The Unified Agricultural Operating System · v1.0 Production Gold
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
              Good things are growing.
            </h1>
            <p className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
              From Balcony Pots to Broadacre Crops & Dairy Herds.
            </p>

            <p className="text-base sm:text-lg text-slate-300 font-normal leading-relaxed">
              One unified platform that automatically tailors its tools to your exact agricultural scale:
              one-tap houseplant hydration, polyculture companion planting, nursery VPD microclimates, CIB&RC agrochemical safety, and FSSAI veterinary quarantine.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <Link
                href="/signup"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-7 py-3.5 rounded-2xl text-base transition-all shadow-xl shadow-emerald-500/20 flex items-center gap-2"
              >
                Start your farm story <ArrowUpRight size={18} />
              </Link>
              <a
                href="#possibilities"
                className="bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 font-bold px-6 py-3.5 rounded-2xl text-base transition-all flex items-center gap-2"
              >
                Take a look around <ArrowRight size={17} />
              </a>
            </div>

            <div className="flex flex-wrap justify-center gap-6 text-xs text-slate-400 pt-2 font-medium">
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> 6 Scale-Adaptive Personas</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> CIB&RC Agrochemical Safety</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> FSSAI Veterinary Quarantine</span>
              <span className="flex items-center gap-1.5"><Check size={14} className="text-emerald-400" /> 100% Private Local RAG Embeddings</span>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* INTERACTIVE DOMAIN & PERSONA SELECTOR */}
        {/* ========================================================================= */}
        <section id="possibilities" className="py-16 px-6 border-t border-slate-900 bg-slate-900/40">
          <div id="domains" className="max-w-7xl mx-auto space-y-12">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold text-emerald-400 tracking-wider uppercase">Interactive Domain Architecture</span>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Select Your Agricultural Scale & Domain
              </h2>
              <p className="text-slate-400 text-base">
                Click any domain below to see how Smart Farm OS automatically declutters its navigation and activates domain-specific intelligence for your needs.
              </p>
            </div>

            {/* Domain Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {DOMAINS.map(domain => {
                const TabIcon = domain.icon
                const isActive = domain.id === activeDomainId
                return (
                  <button
                    key={domain.id}
                    onClick={() => setActiveDomainId(domain.id)}
                    className={`p-4 rounded-2xl border text-left transition-all flex flex-col items-start gap-3 cursor-pointer ${
                      isActive
                        ? 'bg-slate-800/90 border-emerald-500 shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-500'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl ${isActive ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'}`}>
                      <TabIcon size={20} />
                    </div>
                    <div>
                      <div className={`text-sm font-bold ${isActive ? 'text-white' : 'text-slate-300'}`}>
                        {domain.shortLabel}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                        {domain.scale}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Selected Domain Showcase Details */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Left: Domain Details & Capabilities */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${activeDomain.badgeColor}`}>
                      <IconComponent size={14} /> {activeDomain.name}
                    </span>
                    <span className="text-xs text-slate-400 font-mono bg-slate-800/80 px-2.5 py-1 rounded-md">
                      {activeDomain.toolsCount} Active Modules Enabled
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
                    {activeDomain.headline}
                  </h3>

                  <p className="text-slate-300 text-base leading-relaxed">
                    {activeDomain.problemSolved}
                  </p>

                  <div className="space-y-3">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Included Dedicated Modules:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {activeDomain.tools.map((tool, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-xs font-medium bg-slate-800/90 text-slate-200 border border-slate-700/60 px-3 py-1.5 rounded-xl"
                        >
                          <CheckCircle2 size={13} className="text-emerald-400" />
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 flex flex-wrap gap-4">
                    <Link
                      href={`/signup?persona=${activeDomain.id}`}
                      className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-6 py-3 rounded-xl text-sm transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                    >
                      Launch {activeDomain.shortLabel} Workspace <ArrowRight size={16} />
                    </Link>
                    <Link
                      href="/login"
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold px-5 py-3 rounded-xl text-sm transition-all flex items-center gap-2"
                    >
                      Try in Live Demo <ArrowUpRight size={16} />
                    </Link>
                  </div>
                </div>

                {/* Right: Simulated Real-World UI Card */}
                <div className="lg:col-span-5">
                  <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-6 space-y-5 shadow-inner">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                        <IconComponent size={16} className="text-emerald-400" />
                        Live Entity Telemetry
                      </div>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        ACTIVE
                      </span>
                    </div>

                    <div>
                      <h4 className="text-lg font-bold text-white">
                        {activeDomain.previewCard.title}
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {activeDomain.previewCard.subtitle}
                      </p>
                    </div>

                    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                      <div>
                        <div className="text-xs text-slate-400">{activeDomain.previewCard.metricTitle}</div>
                        <div className="text-base font-bold text-white mt-0.5">
                          {activeDomain.previewCard.metricValue}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
                        {activeDomain.previewCard.statusBadge}
                      </span>
                    </div>

                    {activeDomain.previewCard.alertText && (
                      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 flex items-start gap-2.5">
                        <ShieldCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{activeDomain.previewCard.alertText}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SCIENTIFIC COMPLIANCE & LEGAL SAFETY ENGINES */}
        {/* ========================================================================= */}
        <section id="compliance" className="py-20 px-6 max-w-7xl mx-auto space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold text-emerald-400 tracking-wider uppercase">Built-In Agricultural Science</span>
            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              5 Ground-Truth Scientific & Regulatory Engines
            </h2>
            <p className="text-slate-400 text-base">
              Smart Farm OS does not guess. Every critical decision is audited against established agricultural chemistry, veterinary pharmacology, and micrometeorology.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Engine 1 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold">
                <ShieldAlert size={22} />
              </div>
              <h3 className="text-lg font-bold text-white">CIB&RC Agrochemical Safety Engine</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Audits spray tank mixtures against CIB&RC regulations. Prevents alkaline hydrolysis (Copper + Organophosphates), foliar scorch (Sulfur + Oils), and precipitation.
              </p>
            </div>

            {/* Engine 2 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold">
                <HeartPulse size={22} />
              </div>
              <h3 className="text-lg font-bold text-white">FSSAI Veterinary Drug Quarantine</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Automatically calculates antibiotic withdrawal periods for livestock. Prevents tainted milk or meat from entering commercial supply chains in compliance with FSSAI law.
              </p>
            </div>

            {/* Engine 3 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold">
                <Thermometer size={22} />
              </div>
              <h3 className="text-lg font-bold text-white">Psychrometric VPD Microclimate Engine</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Calculates Vapor Pressure Deficit (SVP_leaf - VP_air) in real-time across 5 physiological zones, ensuring nursery seedlings stay in the healthy transpiration sweet spot.
              </p>
            </div>

            {/* Engine 4 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
                <Sprout size={22} />
              </div>
              <h3 className="text-lg font-bold text-white">Polyculture Companion & Allelopathy Matrix</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Cross-references 10+ vegetable crops for synergistic biological pairings and detects allelopathic root exudates before planting raised beds.
              </p>
            </div>

            {/* Engine 5 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold">
                <Sparkles size={22} />
              </div>
              <h3 className="text-lg font-bold text-white">Ollama 768d Local pgvector RAG</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Hyper-localized farm intelligence using on-premise 768-dimensional vector embeddings with strict prompt injection boundary sanitization.
              </p>
            </div>

            {/* Engine 6 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 hover:border-slate-700 transition-all">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">
                <ShieldCheck size={22} />
              </div>
              <h3 className="text-lg font-bold text-white">Statutory Human-in-the-Loop Gate</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                High-risk advice requires farmer verification under EU AI Act High-Risk standards and Indian Insecticides Rules, preventing automated hallucinated actions.
              </p>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* HOW USERS CHOOSE THEIR OPTIONS & SCALE */}
        {/* ========================================================================= */}
        <section id="how-it-works" className="py-20 px-6 border-t border-slate-900 bg-slate-900/30">
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold text-emerald-400 tracking-wider uppercase">User Journey & Flexibility</span>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                How You Choose & Customize Your Workspace
              </h2>
              <p className="text-slate-400 text-base">
                Zero feature overload. Scale up or down effortlessly as your agricultural operation grows.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-slate-950 font-black flex items-center justify-center text-sm">
                  1
                </div>
                <h3 className="text-xl font-bold text-white">Select Scale at Onboarding</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  During signup, our 3-step wizard presents the 6 agricultural personas. Pick your operation scale—whether a single houseplant on a balcony or a 500-acre broadacre farm.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-slate-950 font-black flex items-center justify-center text-sm">
                  2
                </div>
                <h3 className="text-xl font-bold text-white">Automatic Workspace Decluttering</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Smart Farm OS immediately filters out irrelevant tools. Houseplant owners see 4 clean modules; broadacre farmers see cadastral maps, chemical tanks, and Mandi price trackers.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-slate-950 font-black flex items-center justify-center text-sm">
                  3
                </div>
                <h3 className="text-xl font-bold text-white">Reconfigure Anytime in Settings</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Expanding your balcony garden into a commercial nursery or adding a dairy cow? Open <code className="text-emerald-400 font-mono">Settings &gt; Active Toolset</code> to toggle tools on or switch personas with zero data loss.
                </p>
              </div>
            </div>

            <div className="text-center pt-8">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-8 py-4 rounded-2xl text-base transition-all shadow-xl shadow-emerald-500/20"
              >
                Create Your Customized Workspace <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>

        {/* CTA Footer Section */}
        <section className="py-20 px-6 max-w-5xl mx-auto text-center space-y-6">
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Ready for a software that understands your way of growing?
          </h2>
          <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto">
            Experience the real-world agricultural operating system built with scientific rigor, food safety compliance, and zero mock facades.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-4">
            <Link
              href="/signup"
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-8 py-4 rounded-2xl text-base transition-all shadow-xl shadow-emerald-500/20 flex items-center gap-2"
            >
              Get Started Free <ArrowRight size={18} />
            </Link>
            <Link
              href="/login"
              className="bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 font-bold px-7 py-4 rounded-2xl text-base transition-all flex items-center gap-2"
            >
              Sign In to Farm <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-900 bg-slate-950 py-10 px-6 text-center text-xs text-slate-500 space-y-3">
        <div className="flex justify-center">
          <Brand />
        </div>
        <p>© 2026 Smart Farm OS. Certified Production Gold (v1.0.0). Built for real-world agricultural problem-solving.</p>
      </footer>
    </div>
  )
}
