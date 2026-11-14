"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import {
  Search, ChevronRight, Sprout, Calendar, TrendingUp, MapPin,
  IndianRupee, FlaskConical, HeartHandshake, ShieldAlert, CheckCircle2,
  AlertTriangle, Info, ShieldCheck
} from "lucide-react"
import { CROP_DATABASE, searchCrops } from "@/lib/cropData"
import type { CropSeason, CropCategory, CropEntry } from "@/lib/cropTypes"
import { COMPANION_PROFILES, evaluateBedCompanions, type CompanionReport } from "@/lib/companion-matrix"
import { COMMON_SPRAY_CHEMICALS, evaluateTankMix, type TankMixEvaluation } from "@/lib/tank-mix"
import { StatutoryDisclaimer } from "@/components/StatutoryDisclaimer"

const SEASONS: { value: CropSeason | "all"; label: string }[] = [
  { value: "all", label: "All Seasons" },
  { value: "kharif", label: "Kharif" },
  { value: "rabi", label: "Rabi" },
  { value: "zaid", label: "Zaid" },
  { value: "perennial", label: "Perennial" },
]

const CATEGORIES: { value: CropCategory | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "cereal", label: "Cereal" },
  { value: "pulse", label: "Pulse" },
  { value: "oilseed", label: "Oilseed" },
  { value: "cashcrop", label: "Cash Crop" },
  { value: "vegetable", label: "Vegetable" },
  { value: "spice", label: "Spice" },
  { value: "fruit", label: "Fruit" },
]

const SEASON_BADGE_CLASS: Record<string, string> = {
  kharif: "badge-amber",
  rabi: "badge-cyan",
  zaid: "badge-emerald",
  perennial: "badge-purple",
}

const SEASON_LABEL: Record<string, string> = {
  kharif: "Kharif",
  rabi: "Rabi",
  zaid: "Zaid",
  perennial: "Perennial",
}

const ORB_COLORS: Record<string, string> = {
  amber: "bg-amber-500/30",
  cyan: "bg-cyan-500/30",
  emerald: "bg-emerald-500/30",
  purple: "bg-purple-500/30",
  pink: "bg-pink-500/30",
  lime: "bg-lime-500/30",
  yellow: "bg-yellow-500/30",
  orange: "bg-orange-500/30",
  green: "bg-green-500/30",
  rose: "bg-rose-500/30",
}

function CropCard({ crop }: { crop: CropEntry }) {
  const orbColor = ORB_COLORS[crop.colorScheme.primary] || "bg-emerald-500/30"
  const seasonBadge = SEASON_BADGE_CLASS[crop.season] || "badge-emerald"
  const topStates = crop.suitableStates.slice(0, 3).join(", ")
  const hasMoreStates = crop.suitableStates.length > 3

  return (
    <Link
      href={`/dashboard/crop-guidance/${crop.slug}`}
      className="group relative overflow-hidden bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-3xl p-6 hover:bg-white/[0.06] hover:border-white/[0.15] transition-all duration-300 hover:-translate-y-0.5 block"
    >
      <div className={`absolute -top-10 -left-10 w-28 h-28 ${orbColor} rounded-full blur-3xl pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity duration-500`} />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-1">
          <span className="text-3xl">{crop.emoji}</span>
          <span className={`badge ${seasonBadge}`}>{SEASON_LABEL[crop.season]}</span>
        </div>
        <span className="inline-block text-[10px] font-semibold uppercase tracking-widest text-slate-500 bg-white/[0.04] border border-white/[0.06] rounded-full px-2.5 py-0.5 mb-3">
          {crop.category === "cashcrop" ? "Cash Crop" : crop.category}
        </span>
        <h3 className="text-xl font-bold text-white tracking-tight group-hover:text-emerald-300 transition-colors duration-300">
          {crop.name}
        </h3>
        <p className="text-sm text-slate-500 mb-4">{crop.hindiName}</p>
        <div className="border-t border-white/[0.06] my-4" />
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5 text-sm text-slate-400">
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Duration: <span className="text-slate-300 font-medium">{crop.durationDays[0]}–{crop.durationDays[1]} days</span></span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-slate-400">
            <TrendingUp className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Yield: <span className="text-slate-300 font-medium">{crop.expectedYield.min}–{crop.expectedYield.max} {crop.expectedYield.unit}</span></span>
          </div>
          {crop.msp2024 !== null && (
            <div className="flex items-center gap-2.5 text-sm text-slate-400">
              <IndianRupee className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>MSP: <span className="text-slate-300 font-medium">₹{crop.msp2024.toLocaleString("en-IN")}/qtl</span></span>
            </div>
          )}
          <div className="flex items-center gap-2.5 text-sm text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="truncate">Top States: <span className="text-slate-300 font-medium">{topStates}{hasMoreStates && "…"}</span></span>
          </div>
        </div>
        <div className="border-t border-white/[0.06] my-4" />
        <div className="flex items-center gap-2 mb-3">
          <div className={`w-7 h-7 rounded-lg ${crop.colorScheme.iconBg} flex items-center justify-center`}>
            <FlaskConical className={`w-3.5 h-3.5 ${crop.colorScheme.iconColor}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-emerald-400 font-medium truncate">{crop.specialistPersona.name}</p>
            <p className="text-[10px] text-slate-600 truncate">{crop.specialistPersona.institution}</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-emerald-400 group-hover:text-emerald-300 transition-colors">View Full Guide</span>
          <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-1 group-hover:text-emerald-300 transition-all duration-300" />
        </div>
      </div>
    </Link>
  )
}

export default function CropGuidancePage() {
  const [activeSection, setActiveSection] = useState<"library" | "companion" | "tank_mix">("library")

  // Library State
  const [searchQuery, setSearchQuery] = useState("")
  const [activeSeason, setActiveSeason] = useState<CropSeason | "all">("all")
  const [activeCategory, setActiveCategory] = useState<CropCategory | "all">("all")

  // Companion State
  const [selectedCompanionCrops, setSelectedCompanionCrops] = useState<string[]>(["Tomato", "Basil"])
  const companionReport = useMemo(() => evaluateBedCompanions(selectedCompanionCrops), [selectedCompanionCrops])

  // Tank-Mix State
  const [selectedChemicals, setSelectedChemicals] = useState<string[]>(["coc", "chlorpyrifos"])
  const tankMixReport = useMemo(() => evaluateTankMix(selectedChemicals), [selectedChemicals])

  const filteredCrops = useMemo(() => {
    let crops: CropEntry[] = searchQuery ? searchCrops(searchQuery) : [...CROP_DATABASE]
    if (activeSeason !== "all") crops = crops.filter((c) => c.season === activeSeason)
    if (activeCategory !== "all") crops = crops.filter((c) => c.category === activeCategory)
    return crops
  }, [searchQuery, activeSeason, activeCategory])

  const toggleCompanionCrop = (crop: string) => {
    setSelectedCompanionCrops(prev =>
      prev.includes(crop) ? prev.filter(c => c !== crop) : [...prev, crop]
    )
  }

  const toggleChemical = (id: string) => {
    setSelectedChemicals(prev =>
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    )
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <header>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-2">
          <h1 className="text-4xl font-black tracking-tighter text-white">
            Agronomy & Crop Intelligence
          </h1>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full w-fit">
            <Sprout className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-xs font-semibold text-emerald-400">
              ICAR Validated · CIB&RC Standards · Biological Polyculture
            </span>
          </div>
        </div>
        <p className="text-slate-400 text-sm max-w-2xl">
          Scientific research guides, companion polyculture matrices, and pre-spray chemical safety validators.
        </p>
      </header>

      {/* Statutory Notice */}
      <StatutoryDisclaimer domain="agronomy" compact />

      {/* Section Switcher Tabs */}
      <div className="flex gap-2 border-b border-white/[0.08] pb-4 flex-wrap">
        <button
          onClick={() => setActiveSection("library")}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
            activeSection === "library"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
          }`}
        >
          <Sprout className="w-4 h-4" />
          ICAR Crop Guides ({CROP_DATABASE.length})
        </button>

        <button
          onClick={() => setActiveSection("companion")}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
            activeSection === "companion"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
          }`}
        >
          <HeartHandshake className="w-4 h-4" />
          Companion Matrix & Allelopathy
        </button>

        <button
          onClick={() => setActiveSection("tank_mix")}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
            activeSection === "tank_mix"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          CIB&RC Pre-Spray Safety
        </button>
      </div>

      {/* ======================================================== */}
      {/* SECTION 1: CROP LIBRARY */}
      {/* ======================================================== */}
      {activeSection === "library" && (
        <div className="space-y-6">
          <div className="sticky top-0 z-30 -mx-1 px-1 py-4 backdrop-blur-2xl border-b border-white/[0.04]" style={{ backgroundColor: "color-mix(in srgb, var(--color-bg-primary) 80%, transparent)" }}>
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search crops, states, categories…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-farm pl-11"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600 mr-1">Season</span>
                {SEASONS.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setActiveSeason(s.value)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 border ${
                      activeSeason === s.value ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.06]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600 mr-1">Category</span>
                {CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    onClick={() => setActiveCategory(c.value)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 border ${
                      activeCategory === c.value ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.06]"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <p className="text-xs text-slate-500">
                Showing <span className="text-slate-300 font-semibold">{filteredCrops.length}</span> of {CROP_DATABASE.length} crops
              </p>
            </div>
          </div>

          {filteredCrops.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 stagger-children">
              {filteredCrops.map((crop) => (
                <CropCard key={crop.slug} crop={crop} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-24 animate-fade-in">
              <Sprout className="w-12 h-12 text-slate-600 mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">No crops found</h3>
              <p className="text-sm text-slate-500 text-center max-w-sm">Try clearing your filters.</p>
              <button onClick={() => { setSearchQuery(""); setActiveSeason("all"); setActiveCategory("all") }} className="btn-ghost mt-6">
                Clear all filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 2: COMPANION MATRIX & ALLELOPATHY */}
      {/* ======================================================== */}
      {activeSection === "companion" && (
        <div className="space-y-6">
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3 mb-2">
              <HeartHandshake className="w-7 h-7 text-emerald-400" />
              Interactive Companion Planting & Antagonism Matrix
            </h2>
            <p className="text-slate-400 text-sm mb-6">
              Select crops intended for the same raised bed or polyculture strip to simulate allelopathic root exudates and natural pest deterrence.
            </p>

            {/* Crop Selector Chips */}
            <div className="space-y-2 mb-6">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest block">Select Crops in Polyculture Bed:</span>
              <div className="flex flex-wrap gap-2">
                {Object.keys(COMPANION_PROFILES).map((crop) => {
                  const isSelected = selectedCompanionCrops.includes(crop)
                  return (
                    <button
                      key={crop}
                      onClick={() => toggleCompanionCrop(crop)}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all border ${
                        isSelected
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                          : "bg-white/[0.03] text-slate-400 border-white/[0.06] hover:bg-white/[0.06]"
                      }`}
                    >
                      {crop} {isSelected && "✓"}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Live Polyculture Analysis Readout */}
            <div className="bg-black/30 border border-white/[0.08] rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
                <div>
                  <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Polyculture Synergy Score</span>
                  <p className="text-4xl font-black text-white font-mono mt-1">{companionReport.score} <span className="text-lg text-emerald-400">/ 100</span></p>
                </div>
                <span className={`badge text-sm py-1.5 px-4 ${
                  companionReport.score >= 80 ? "badge-emerald" : companionReport.score >= 50 ? "badge-amber" : "badge-red"
                }`}>
                  {companionReport.score >= 80 ? "High Biological Synergy" : companionReport.score >= 50 ? "Moderate Polyculture" : "Critical Incompatible Antagonism"}
                </span>
              </div>

              {/* Synergies */}
              {companionReport.synergies.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Verified Biological Synergies ({companionReport.synergies.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {companionReport.synergies.map((s, i) => (
                      <div key={i} className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs space-y-1">
                        <strong className="text-white text-sm block">{s.cropA} + {s.cropB}</strong>
                        <p className="text-emerald-300 leading-relaxed">{s.benefit}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Antagonisms */}
              {companionReport.antagonisms.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-red-400 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> Chemical / Pest Antagonisms ({companionReport.antagonisms.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {companionReport.antagonisms.map((a, i) => (
                      <div key={i} className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs space-y-1">
                        <strong className="text-white text-sm block">{a.cropA} × {a.cropB}</strong>
                        <p className="text-red-300 leading-relaxed">{a.warning}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Permaculture Advice */}
              {companionReport.recommendations.length > 0 && (
                <div className="p-4 bg-white/[0.02] border border-white/[0.06] rounded-xl text-xs text-slate-300">
                  <span className="font-bold text-white block mb-1">Permaculture Design Recommendations:</span>
                  {companionReport.recommendations.map((r, i) => (
                    <p key={i} className="mt-1 text-slate-400">• {r}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION 3: CIB&RC AGROCHEMICAL TANK-MIX SAFETY */}
      {/* ======================================================== */}
      {activeSection === "tank_mix" && (
        <div className="space-y-6">
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3 mb-2">
              <ShieldAlert className="w-7 h-7 text-amber-400" />
              CIB&RC Agrochemical Pre-Spray Tank-Mix Safety Engine
            </h2>
            <p className="text-slate-400 text-sm mb-6">
              Validate chemical compatibility before tank loading. Prevents chemical curdling, nozzle clogging, and catastrophic crop phytotoxicity.
            </p>

            {/* Chemical Selector */}
            <div className="space-y-2 mb-6">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest block">Select Chemicals for Spray Tank:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {COMMON_SPRAY_CHEMICALS.map((chem) => {
                  const isSelected = selectedChemicals.includes(chem.id)
                  return (
                    <button
                      key={chem.id}
                      onClick={() => toggleChemical(chem.id)}
                      className={`p-3 rounded-xl text-left transition-all border text-xs ${
                        isSelected
                          ? "bg-emerald-500/20 text-white border-emerald-500/40 shadow-[0_0_10px_rgba(16,185,129,0.15)]"
                          : "bg-white/[0.02] text-slate-400 border-white/[0.06] hover:bg-white/[0.05]"
                      }`}
                    >
                      <strong className="text-white block">{chem.name}</strong>
                      <span className="text-slate-500 text-[11px] block mt-0.5">{chem.activeIngredient}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Analysis Readout */}
            <div className={`p-6 rounded-2xl border transition-all ${
              tankMixReport.severity === "prohibited"
                ? "bg-red-500/10 border-red-500/30"
                : tankMixReport.severity === "warning"
                ? "bg-amber-500/10 border-amber-500/30"
                : "bg-emerald-500/10 border-emerald-500/30"
            }`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  {tankMixReport.severity === "prohibited" ? (
                    <AlertTriangle className="w-6 h-6 text-red-400" />
                  ) : tankMixReport.severity === "warning" ? (
                    <AlertTriangle className="w-6 h-6 text-amber-400" />
                  ) : (
                    <ShieldCheck className="w-6 h-6 text-emerald-400" />
                  )}
                  <h3 className="text-lg font-bold text-white">
                    {tankMixReport.severity === "prohibited"
                      ? "PROHIBITED TANK MIX: Severe Phytotoxicity / Chemical Degradation"
                      : tankMixReport.severity === "warning"
                      ? "CAUTION: Potential Crop Stress or Agitation Requirement"
                      : "SAFE TANK MIX: Chemical & Physical Compatibility Verified"}
                  </h3>
                </div>
                <span className={`badge ${
                  tankMixReport.severity === "prohibited" ? "badge-red" : tankMixReport.severity === "warning" ? "badge-amber" : "badge-emerald"
                }`}>
                  {tankMixReport.severity.toUpperCase()}
                </span>
              </div>

              {tankMixReport.conflicts.length > 0 && (
                <div className="space-y-3 mb-4">
                  {tankMixReport.conflicts.map((c, i) => (
                    <div key={i} className="p-3 bg-black/40 rounded-xl border border-white/[0.08] text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="text-white text-sm">{c.chemicalA} + {c.chemicalB}</strong>
                        <span className="text-[10px] text-amber-400 font-semibold uppercase">{c.title}</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{c.rationale}</p>
                      <p className="text-[10px] text-slate-500 italic mt-1">Regulatory Ref: {c.standard}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1 text-xs text-slate-300">
                <strong className="block text-white mb-1">Recommended Application Protocol:</strong>
                {tankMixReport.safePractices.map((p, i) => (
                  <p key={i}>• {p}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
