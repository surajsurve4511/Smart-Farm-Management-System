"use client"

import { useState, useEffect, useTransition } from "react"
import {
  MapPinned, Plus, Sprout, ChevronRight, Droplets, Ruler,
  Loader2, Trash2, Pencil, X, Leaf, Activity, CheckCircle2, AlertCircle,
  Sun, HeartHandshake, ShieldCheck, Check
} from "lucide-react"
import { SOIL_TYPES, WATER_SOURCES, CROP_TYPES, CROP_STAGES } from "@/lib/constants"
import { getFarms, createFarm, deleteFarm, createPlot, deletePlot } from "./actions"
import { getPersonalPlants, createPersonalPlant, waterPersonalPlant, deletePersonalPlant } from "./plant-actions"
import { getHomesteadBeds, createHomesteadBed, deleteHomesteadBed, evaluateBedCompatibilityAction } from "./bed-actions"
import type { CompanionReport } from "@/lib/companion-matrix"

const STAGE_PROGRESS: Record<string, { pct: number; color: string; label: string }> = {
  sowing: { pct: 15, color: "bg-amber-400", label: "Sowing" },
  germination: { pct: 30, color: "bg-lime-400", label: "Germination" },
  vegetative: { pct: 55, color: "bg-emerald-400", label: "Vegetative Growth" },
  flowering: { pct: 75, color: "bg-cyan-400", label: "Flowering" },
  fruiting: { pct: 85, color: "bg-purple-400", label: "Fruiting" },
  harvesting: { pct: 95, color: "bg-amber-500", label: "Harvesting" },
  fallow: { pct: 0, color: "bg-slate-500", label: "Fallow Field" },
}

export default function FarmsPage() {
  const [activeTab, setActiveTab] = useState<"farms" | "plants" | "beds">("farms")
  const [farms, setFarms] = useState<any[]>([])
  const [plants, setPlants] = useState<any[]>([])
  const [beds, setBeds] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isPending, startTransition] = useTransition()

  // Modals
  const [showAddFarm, setShowAddFarm] = useState(false)
  const [showAddPlot, setShowAddPlot] = useState<string | null>(null)
  const [showAddPlant, setShowAddPlant] = useState(false)
  const [showAddBed, setShowAddBed] = useState(false)
  const [companionReport, setCompanionReport] = useState<CompanionReport | null>(null)
  const [selectedBedForCompanion, setSelectedBedForCompanion] = useState<any | null>(null)

  // Forms
  const [farmForm, setFarmForm] = useState({ name: "", total_area_acres: "", soil_type: "", water_source: "" })
  const [plotForm, setPlotForm] = useState({ name: "", area_acres: "", current_crop: "", crop_stage: "", sowing_date: "" })
  const [plantForm, setPlantForm] = useState({ plantNickname: "", species: "", potSizeInches: "8", lightExposure: "Bright Indirect", wateringFrequencyDays: "7" })
  const [bedForm, setBedForm] = useState({ bedLabel: "", lengthFeet: "8", widthFeet: "4", soilMix: "Compost & Topsoil Blend", primaryCrops: "Tomato, Basil" })

  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    setLoading(true)
    try {
      const [fData, pData, bData] = await Promise.all([
        getFarms().catch(() => []),
        getPersonalPlants().catch(() => []),
        getHomesteadBeds().catch(() => []),
      ])
      setFarms(fData)
      setPlants(pData)
      setBeds(bData)
    } finally {
      setLoading(false)
    }
  }

  // Farm Actions
  async function handleCreateFarm() {
    if (!farmForm.name.trim()) return
    startTransition(async () => {
      await createFarm({
        name: farmForm.name.trim(),
        total_area_acres: farmForm.total_area_acres ? parseFloat(farmForm.total_area_acres) : null,
        soil_type: farmForm.soil_type || null,
        water_source: farmForm.water_source || null,
      })
      setShowAddFarm(false)
      setFarmForm({ name: "", total_area_acres: "", soil_type: "", water_source: "" })
      await loadAll()
    })
  }

  async function handleDeleteFarm(id: string) {
    if (!confirm("Delete this farm and all its plots?")) return
    startTransition(async () => {
      await deleteFarm(id)
      await loadAll()
    })
  }

  async function handleCreatePlot(farmId: string) {
    if (!plotForm.name.trim()) return
    startTransition(async () => {
      await createPlot({
        farm_id: farmId,
        name: plotForm.name.trim(),
        area_acres: plotForm.area_acres ? parseFloat(plotForm.area_acres) : null,
        current_crop: plotForm.current_crop || null,
        crop_stage: plotForm.crop_stage || null,
        sowing_date: plotForm.sowing_date || null,
      })
      setShowAddPlot(null)
      setPlotForm({ name: "", area_acres: "", current_crop: "", crop_stage: "", sowing_date: "" })
      await loadAll()
    })
  }

  async function handleDeletePlot(id: string) {
    if (!confirm("Delete this plot?")) return
    startTransition(async () => {
      await deletePlot(id)
      await loadAll()
    })
  }

  // Personal Plants Actions
  async function handleCreatePlant() {
    if (!plantForm.plantNickname.trim()) return
    startTransition(async () => {
      await createPersonalPlant({
        plantNickname: plantForm.plantNickname.trim(),
        species: plantForm.species.trim() || undefined,
        potSizeInches: plantForm.potSizeInches ? parseFloat(plantForm.potSizeInches) : undefined,
        lightExposure: plantForm.lightExposure || undefined,
        wateringFrequencyDays: plantForm.wateringFrequencyDays ? parseInt(plantForm.wateringFrequencyDays) : undefined,
      })
      setShowAddPlant(false)
      setPlantForm({ plantNickname: "", species: "", potSizeInches: "8", lightExposure: "Bright Indirect", wateringFrequencyDays: "7" })
      await loadAll()
    })
  }

  async function handleWaterPlant(plantId: string) {
    startTransition(async () => {
      await waterPersonalPlant(plantId)
      await loadAll()
    })
  }

  async function handleDeletePlant(plantId: string) {
    if (!confirm("Delete this plant record?")) return
    startTransition(async () => {
      await deletePersonalPlant(plantId)
      await loadAll()
    })
  }

  // Homestead Bed Actions
  async function handleCreateBed() {
    if (!bedForm.bedLabel.trim()) return
    startTransition(async () => {
      const cropsList = bedForm.primaryCrops
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)

      await createHomesteadBed({
        bedLabel: bedForm.bedLabel.trim(),
        lengthFeet: bedForm.lengthFeet ? parseFloat(bedForm.lengthFeet) : undefined,
        widthFeet: bedForm.widthFeet ? parseFloat(bedForm.widthFeet) : undefined,
        soilMix: bedForm.soilMix || undefined,
        primaryCrops: cropsList.length ? cropsList : undefined,
      })
      setShowAddBed(false)
      setBedForm({ bedLabel: "", lengthFeet: "8", widthFeet: "4", soilMix: "Compost & Topsoil Blend", primaryCrops: "Tomato, Basil" })
      await loadAll()
    })
  }

  async function handleDeleteBed(bedId: string) {
    if (!confirm("Delete this raised bed?")) return
    startTransition(async () => {
      await deleteHomesteadBed(bedId)
      await loadAll()
    })
  }

  async function checkBedCompanions(bed: any) {
    setSelectedBedForCompanion(bed)
    const report = await evaluateBedCompatibilityAction(bed.primary_crops || [])
    setCompanionReport(report)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tighter text-white flex items-center gap-3">
            <MapPinned className="w-8 sm:w-10 h-8 sm:h-10 text-emerald-400" />
            Growing Spaces & Plots
          </h1>
          <p className="text-slate-400 mt-1 text-sm sm:text-base font-light">
            Unified acreage and container management: from balcony pots and raised beds to open-field cadastral sectors.
          </p>
        </div>

        {/* Tab-aware Primary Action */}
        <div className="flex gap-2">
          {activeTab === "farms" && (
            <button onClick={() => setShowAddFarm(true)} className="btn-primary w-fit">
              <Plus className="w-5 h-5" />
              Add Farm
            </button>
          )}
          {activeTab === "plants" && (
            <button onClick={() => setShowAddPlant(true)} className="btn-primary w-fit">
              <Plus className="w-5 h-5" />
              Add Potted Plant
            </button>
          )}
          {activeTab === "beds" && (
            <button onClick={() => setShowAddBed(true)} className="btn-primary w-fit">
              <Plus className="w-5 h-5" />
              Add Raised Bed
            </button>
          )}
        </div>
      </header>

      {/* Domain Mode Tabs */}
      <div className="flex gap-2 border-b border-white/[0.08] pb-4 flex-wrap">
        <button
          onClick={() => setActiveTab("farms")}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
            activeTab === "farms"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
          }`}
        >
          <Activity className="w-4 h-4" />
          Open Fields & Plots ({farms.length})
        </button>

        <button
          onClick={() => setActiveTab("plants")}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
            activeTab === "plants"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
          }`}
        >
          <Leaf className="w-4 h-4" />
          Potted Greenery & Plants ({plants.length})
        </button>

        <button
          onClick={() => setActiveTab("beds")}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
            activeTab === "beds"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
          }`}
        >
          <Sprout className="w-4 h-4" />
          Homestead Raised Beds ({beds.length})
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: BROADACRE FARMS & PLOTS */}
      {/* ======================================================== */}
      {activeTab === "farms" && (
        <div className="space-y-8">
          {farms.length === 0 ? (
            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-12 sm:p-16 text-center shadow-2xl">
              <MapPinned className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">No farms registered yet</h2>
              <p className="text-slate-400 mb-6 max-w-md mx-auto text-sm">
                Start with your first farm. Add its plots, choose your crops, and keep each season in view.
              </p>
              <button onClick={() => setShowAddFarm(true)} className="btn-primary">
                <Plus className="w-5 h-5" />
                Add Your First Farm
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {farms.map((farm: any) => {
                const plots = farm.plots || []
                const cultivatedArea = plots.reduce((acc: number, p: any) => acc + (parseFloat(p.area_acres) || 0), 0)
                const totalArea = parseFloat(farm.total_area_acres) || 0

                return (
                  <div key={farm.id} className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl overflow-hidden shadow-2xl">
                    <div className="p-6 sm:p-8 border-b border-white/[0.08]">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div>
                          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                            {farm.name}
                            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                              {plots.length} {plots.length === 1 ? "Sector" : "Sectors"}
                            </span>
                          </h2>
                          <p className="text-slate-400 mt-1 text-sm">
                            {farm.soil_type || "Mixed Soil"} • Irrigation: {farm.water_source || "Groundwater / Rainfed"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-sm font-semibold flex items-center gap-2">
                            <Ruler className="w-4 h-4" />
                            {totalArea > 0 ? `${totalArea} Acres Total` : "Area Unspecified"}
                          </div>
                          <div className="px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 text-sm font-semibold flex items-center gap-2">
                            <Droplets className="w-4 h-4" />
                            {farm.water_source || "Canal / Well"}
                          </div>
                          <button onClick={() => handleDeleteFarm(farm.id)} className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 hover:bg-red-500/20 transition-colors" title="Delete Farm">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Plots Grid */}
                    <div className="p-6 sm:p-8">
                      <div className="flex items-center justify-between mb-6">
                        <h3 className="text-sm font-bold text-emerald-500/70 uppercase tracking-[0.2em]">Active Plots ({plots.length})</h3>
                        <button
                          onClick={() => {
                            setShowAddPlot(farm.id)
                            setPlotForm({ name: "", area_acres: "", current_crop: "", crop_stage: "", sowing_date: "" })
                          }}
                          className="btn-primary text-xs"
                        >
                          <Plus className="w-4 h-4" />
                          Add Plot
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {plots.map((plot: any) => {
                          const stageKey = (plot.crop_stage || "vegetative").toLowerCase()
                          const stageInfo = STAGE_PROGRESS[stageKey] || STAGE_PROGRESS.vegetative

                          return (
                            <div key={plot.id} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 hover:border-emerald-500/30 transition-all group relative">
                              <div className="flex items-start justify-between mb-3">
                                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                                  <Sprout className="w-5 h-5 text-emerald-400" />
                                </div>
                                <button onClick={() => handleDeletePlot(plot.id)} className="p-1 text-slate-600 hover:text-red-400 transition-colors" title="Delete Plot">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                              <h4 className="font-semibold text-white text-base mb-1">{plot.name}</h4>
                              <p className="text-slate-400 text-xs mb-3">{plot.area_acres || "—"} acres</p>
                              <div className="space-y-3 pt-2 border-t border-white/[0.05]">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-slate-400">Current Crop</span>
                                  <span className="text-white font-medium">{plot.current_crop || "Unassigned"}</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-slate-400">Growth Stage</span>
                                  <span className="text-cyan-400 font-medium capitalize">{plot.crop_stage || "Vegetative"}</span>
                                </div>
                                <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                                  <div className={`h-full ${stageInfo.color}`} style={{ width: `${stageInfo.pct}%` }} />
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: PERSONAL POTTED PLANTS & GREENERY */}
      {/* ======================================================== */}
      {activeTab === "plants" && (
        <div className="space-y-6">
          <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Leaf className="w-5 h-5 text-emerald-400" />
                Individual Plant Care & Hydration Ledger
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Real-world preventive watering to eliminate root rot and moisture stress for indoor containers.
              </p>
            </div>
            <button onClick={() => setShowAddPlant(true)} className="btn-primary text-xs">
              <Plus className="w-4 h-4" />
              Add Plant
            </button>
          </div>

          {plants.length === 0 ? (
            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-16 text-center">
              <Leaf className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">No potted plants registered</h3>
              <p className="text-slate-400 mb-6 text-sm">Add your balcony pots, monsteras, or herbs to track individual watering schedules.</p>
              <button onClick={() => setShowAddPlant(true)} className="btn-primary">
                <Plus className="w-5 h-5" />
                Add First Plant
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {plants.map((plant: any) => {
                const daysSince = plant.last_watered_date
                  ? Math.floor((Date.now() - new Date(plant.last_watered_date).getTime()) / (1000 * 60 * 60 * 24))
                  : 999
                const needsWater = daysSince >= (plant.watering_frequency_days || 7)

                return (
                  <div key={plant.id} className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-6 hover:border-emerald-500/30 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                          <Sprout className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`badge ${needsWater ? "badge-amber" : "badge-emerald"}`}>
                            {needsWater ? "Needs Water" : "Thriving"}
                          </span>
                          <button onClick={() => handleDeletePlant(plant.id)} className="p-1 text-slate-600 hover:text-red-400 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-lg font-bold text-white">{plant.plant_nickname}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{plant.species || "Houseplant"} • {plant.pot_size_inches}&quot; Container</p>

                      <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                        <div className="bg-black/20 p-2.5 rounded-xl border border-white/[0.04]">
                          <span className="text-slate-500 block">Light</span>
                          <span className="text-slate-300 font-semibold">{plant.light_exposure || "Indirect"}</span>
                        </div>
                        <div className="bg-black/20 p-2.5 rounded-xl border border-white/[0.04]">
                          <span className="text-slate-500 block">Water Frequency</span>
                          <span className="text-slate-300 font-semibold">Every {plant.watering_frequency_days}d</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/[0.06] text-xs text-slate-400 flex items-center justify-between">
                        <span>Last watered:</span>
                        <span className="text-slate-200 font-mono">
                          {plant.last_watered_date ? new Date(plant.last_watered_date).toLocaleDateString("en-IN") : "Never logged"}
                        </span>
                      </div>
                    </div>

                    {/* 1-Tap Watered Today Action */}
                    <button
                      type="button"
                      onClick={() => handleWaterPlant(plant.id)}
                      disabled={isPending}
                      className="mt-5 w-full btn-primary justify-center text-xs py-2.5"
                      data-testid="water-plant-button"
                    >
                      <Droplets className="w-4 h-4 text-cyan-400" />
                      Watered Today
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: HOMESTEAD RAISED BEDS & COMPANION CHECKER */}
      {/* ======================================================== */}
      {activeTab === "beds" && (
        <div className="space-y-6">
          <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-emerald-400" />
                Homestead Raised Beds & Companion Synergies
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Polyculture optimization: prevent allelopathic stunt and insect buildup by pairing synergistic crops.
              </p>
            </div>
            <button onClick={() => setShowAddBed(true)} className="btn-primary text-xs">
              <Plus className="w-4 h-4" />
              Add Raised Bed
            </button>
          </div>

          {beds.length === 0 ? (
            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-16 text-center">
              <Sprout className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-2">No raised beds registered</h3>
              <p className="text-slate-400 mb-6 text-sm">Create raised beds with dimensions and companion crop combinations.</p>
              <button onClick={() => setShowAddBed(true)} className="btn-primary">
                <Plus className="w-5 h-5" />
                Add First Raised Bed
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {beds.map((bed: any) => {
                const crops: string[] = bed.primary_crops || []
                return (
                  <div key={bed.id} className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-6 hover:border-emerald-500/30 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                          <Sprout className="w-5 h-5 text-purple-400" />
                        </div>
                        <button onClick={() => handleDeleteBed(bed.id)} className="p-1 text-slate-600 hover:text-red-400 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <h3 className="text-lg font-bold text-white">{bed.bed_label}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {bed.length_feet}&apos; × {bed.width_feet}&apos; ({(parseFloat(bed.length_feet) * parseFloat(bed.width_feet)).toFixed(0)} sq ft)
                      </p>

                      <div className="mt-3 bg-black/20 p-3 rounded-xl border border-white/[0.04]">
                        <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">Living Soil Blend</span>
                        <p className="text-xs text-slate-300 font-medium truncate">{bed.soil_mix || "Standard organic mix"}</p>
                      </div>

                      <div className="mt-3">
                        <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">Planted Crops</span>
                        <div className="flex flex-wrap gap-1.5">
                          {crops.map((c) => (
                            <span key={c} className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => checkBedCompanions(bed)}
                      className="mt-5 w-full btn-secondary justify-center text-xs py-2.5"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Validate Companion Matrix
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* Companion Compatibility Modal */}
          {companionReport && selectedBedForCompanion && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <div className="bg-[var(--color-bg-card)] border border-white/[0.1] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl animate-fade-in-up">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                      <HeartHandshake className="w-5 h-5 text-emerald-400" />
                      {selectedBedForCompanion.bed_label} Compatibility
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Biological Polyculture Analysis</p>
                  </div>
                  <button onClick={() => { setCompanionReport(null); setSelectedBedForCompanion(null) }} className="text-slate-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
                  {/* Score */}
                  <div className="bg-black/30 p-4 rounded-2xl border border-white/[0.08] flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400 uppercase font-semibold">Polyculture Synergy Score</span>
                      <p className="text-2xl font-bold text-emerald-400 font-mono mt-0.5">{companionReport.score} / 100</p>
                    </div>
                    <span className={`badge ${companionReport.score >= 80 ? "badge-emerald" : companionReport.score >= 50 ? "badge-amber" : "badge-red"}`}>
                      {companionReport.score >= 80 ? "High Synergy" : companionReport.score >= 50 ? "Moderate" : "Incompatible Antagonism"}
                    </span>
                  </div>

                  {/* Synergies */}
                  {companionReport.synergies.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs uppercase font-bold text-emerald-400 tracking-wider">Beneficial Synergies</span>
                      {companionReport.synergies.map((s, i) => (
                        <div key={i} className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-xs">
                          <strong className="text-white block mb-0.5">{s.cropA} + {s.cropB}</strong>
                          <span className="text-emerald-300">{s.benefit}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Antagonisms */}
                  {companionReport.antagonisms.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs uppercase font-bold text-red-400 tracking-wider">Biological Incompatibilities</span>
                      {companionReport.antagonisms.map((a, i) => (
                        <div key={i} className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs">
                          <strong className="text-white block mb-0.5">{a.cropA} × {a.cropB}</strong>
                          <span className="text-red-300">{a.warning}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Recommendations */}
                  {companionReport.recommendations.length > 0 && (
                    <div className="bg-white/[0.02] p-3 rounded-xl border border-white/[0.06] text-xs text-slate-400">
                      <span className="text-slate-300 font-bold block mb-1">Permaculture Advice:</span>
                      {companionReport.recommendations.map((r, i) => (
                        <p key={i} className="mt-1">• {r}</p>
                      ))}
                    </div>
                  )}
                </div>

                <button onClick={() => { setCompanionReport(null); setSelectedBedForCompanion(null) }} className="btn-primary w-full mt-6 justify-center">
                  Close Report
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* MODALS */}
      {/* ======================================================== */}

      {/* Add Potted Plant Modal */}
      {showAddPlant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Leaf className="w-5 h-5 text-emerald-400" />
                Add Potted Plant
              </h3>
              <button onClick={() => setShowAddPlant(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Plant Nickname *</label>
                <input
                  type="text"
                  placeholder="e.g. Balcony Monstera #1"
                  value={plantForm.plantNickname}
                  onChange={(e) => setPlantForm({ ...plantForm, plantNickname: e.target.value })}
                  className="input-farm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Species / Variety</label>
                  <input
                    type="text"
                    placeholder="e.g. Monstera Deliciosa"
                    value={plantForm.species}
                    onChange={(e) => setPlantForm({ ...plantForm, species: e.target.value })}
                    className="input-farm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Pot Size (Inches)</label>
                  <input
                    type="number"
                    value={plantForm.potSizeInches}
                    onChange={(e) => setPlantForm({ ...plantForm, potSizeInches: e.target.value })}
                    className="input-farm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Light Exposure</label>
                  <select
                    value={plantForm.lightExposure}
                    onChange={(e) => setPlantForm({ ...plantForm, lightExposure: e.target.value })}
                    className="input-farm select-farm"
                  >
                    <option value="Direct Full Sun">Direct Full Sun</option>
                    <option value="Bright Indirect">Bright Indirect</option>
                    <option value="Medium Shade">Medium Shade</option>
                    <option value="Low Light">Low Light</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Water Every (Days)</label>
                  <input
                    type="number"
                    value={plantForm.wateringFrequencyDays}
                    onChange={(e) => setPlantForm({ ...plantForm, wateringFrequencyDays: e.target.value })}
                    className="input-farm"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowAddPlant(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="button" onClick={handleCreatePlant} disabled={isPending || !plantForm.plantNickname.trim()} className="btn-primary flex-1 justify-center">
                  {isPending ? "Saving..." : "Save Plant"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Raised Bed Modal */}
      {showAddBed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Sprout className="w-5 h-5 text-purple-400" />
                Add Homestead Raised Bed
              </h3>
              <button onClick={() => setShowAddBed(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Bed Label *</label>
                <input
                  type="text"
                  placeholder="e.g. North Kitchen Bed A"
                  value={bedForm.bedLabel}
                  onChange={(e) => setBedForm({ ...bedForm, bedLabel: e.target.value })}
                  className="input-farm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Length (ft)</label>
                  <input
                    type="number"
                    value={bedForm.lengthFeet}
                    onChange={(e) => setBedForm({ ...bedForm, lengthFeet: e.target.value })}
                    className="input-farm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Width (ft)</label>
                  <input
                    type="number"
                    value={bedForm.widthFeet}
                    onChange={(e) => setBedForm({ ...bedForm, widthFeet: e.target.value })}
                    className="input-farm"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Soil Mix</label>
                <input
                  type="text"
                  placeholder="e.g. 50% Vermicompost, 30% Coco peat, 20% Topsoil"
                  value={bedForm.soilMix}
                  onChange={(e) => setBedForm({ ...bedForm, soilMix: e.target.value })}
                  className="input-farm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Primary Crops (comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Tomato, Basil, Marigold"
                  value={bedForm.primaryCrops}
                  onChange={(e) => setBedForm({ ...bedForm, primaryCrops: e.target.value })}
                  className="input-farm"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowAddBed(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="button" onClick={handleCreateBed} disabled={isPending || !bedForm.bedLabel.trim()} className="btn-primary flex-1 justify-center">
                  {isPending ? "Saving..." : "Save Raised Bed"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Farm Modal */}
      {showAddFarm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Register New Farm</h3>
              <button onClick={() => setShowAddFarm(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Farm Name</label>
                <input type="text" placeholder="e.g. Green Valley Sector 1" value={farmForm.name} onChange={(e) => setFarmForm({ ...farmForm, name: e.target.value })} className="input-farm" />
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Total Area (Acres)</label>
                <input type="number" placeholder="e.g. 15.5" step="0.5" value={farmForm.total_area_acres} onChange={(e) => setFarmForm({ ...farmForm, total_area_acres: e.target.value })} className="input-farm" />
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Soil Type</label>
                <select value={farmForm.soil_type} onChange={(e) => setFarmForm({ ...farmForm, soil_type: e.target.value })} className="input-farm select-farm">
                  <option value="">Select Soil Type</option>
                  {SOIL_TYPES.map((s) => (<option key={s} value={s}>{s}</option>))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Water Source</label>
                <select value={farmForm.water_source} onChange={(e) => setFarmForm({ ...farmForm, water_source: e.target.value })} className="input-farm select-farm">
                  <option value="">Select Water Source</option>
                  {WATER_SOURCES.map((w) => (<option key={w} value={w}>{w}</option>))}
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowAddFarm(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="button" onClick={handleCreateFarm} disabled={isPending || !farmForm.name.trim()} className="btn-primary flex-1 justify-center">
                  {isPending ? "Saving..." : "Create Farm"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Plot Modal */}
      {showAddPlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Add Plot to Farm</h3>
              <button onClick={() => setShowAddPlot(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Plot Name / Sector</label>
                <input type="text" placeholder="e.g. North Acre Wheat Block" value={plotForm.name} onChange={(e) => setPlotForm({ ...plotForm, name: e.target.value })} className="input-farm" />
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Plot Area (Acres)</label>
                <input type="number" placeholder="e.g. 4.0" step="0.5" value={plotForm.area_acres} onChange={(e) => setPlotForm({ ...plotForm, area_acres: e.target.value })} className="input-farm" />
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Current Crop</label>
                <select value={plotForm.current_crop} onChange={(e) => setPlotForm({ ...plotForm, current_crop: e.target.value })} className="input-farm select-farm">
                  <option value="">Select Crop</option>
                  {CROP_TYPES.map((c) => (<option key={c} value={c}>{c}</option>))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Crop Stage</label>
                <select value={plotForm.crop_stage} onChange={(e) => setPlotForm({ ...plotForm, crop_stage: e.target.value })} className="input-farm select-farm">
                  <option value="">Select Stage</option>
                  {CROP_STAGES.map((s) => (<option key={s.value} value={s.value}>{s.label}</option>))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5 block">Sowing Date</label>
                <input type="date" value={plotForm.sowing_date} onChange={(e) => setPlotForm({ ...plotForm, sowing_date: e.target.value })} className="input-farm" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowAddPlot(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="button" onClick={() => handleCreatePlot(showAddPlot)} disabled={isPending || !plotForm.name.trim()} className="btn-primary flex-1 justify-center">
                  {isPending ? "Saving..." : "Add Plot"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
