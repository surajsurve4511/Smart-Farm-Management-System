"use client"

import { useState, useEffect, useTransition } from "react"
import {
  Package, Plus, Loader2, Trash2, X, AlertTriangle, Sprout,
  Thermometer, Droplets, Wind, ArrowRight, Gauge, CheckCircle2, ShieldCheck
} from "lucide-react"
import { INVENTORY_TYPES } from "@/lib/constants"
import { getInventory, addItem, deleteItem } from "./actions"
import { getNurseryBatches, createNurseryBatch, advanceNurseryBatchStage, deleteNurseryBatch } from "./nursery-actions"
import { calculateVPD, type VpdResult } from "@/lib/vpd"

const BATCH_STAGES = [
  { value: "sowing", label: "Sowing", color: "badge-amber" },
  { value: "germination", label: "Germination", color: "badge-lime" },
  { value: "hardening", label: "Hardening", color: "badge-cyan" },
  { value: "ready_for_dispatch", label: "Ready for Dispatch", color: "badge-emerald" },
]

export default function InventoryPage() {
  const [activeTab, setActiveTab] = useState<"storage" | "nursery">("storage")
  const [items, setItems] = useState<any[]>([])
  const [batches, setBatches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("all")
  const [showAdd, setShowAdd] = useState(false)
  const [showAddBatch, setShowAddBatch] = useState(false)
  const [isPending, startTransition] = useTransition()

  // Storage form
  const [form, setForm] = useState({
    item_type: "seed", item_name: "", quantity: "", unit: "kg",
    purchase_price: "", storage_location: "", expiry_date: ""
  })

  // Nursery batch form
  const [batchForm, setBatchForm] = useState({
    batchCode: "BATCH-" + Math.floor(1000 + Math.random() * 9000),
    cropVariety: "Tomato F1 Hybrid",
    trayType: "104_cell",
    trayCount: "25",
    stage: "sowing",
    targetDispatchDate: "",
    notes: ""
  })

  // Live VPD Calculator State
  const [vpdTemp, setVpdTemp] = useState("26")
  const [vpdHumidity, setVpdHumidity] = useState("70")
  const [vpdResult, setVpdResult] = useState<VpdResult>(() => calculateVPD(26, 70))

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const [inv, btc] = await Promise.all([
        getInventory().catch(() => []),
        getNurseryBatches().catch(() => []),
      ])
      setItems(inv)
      setBatches(btc)
    } finally {
      setLoading(false)
    }
  }

  // Update VPD when inputs change
  useEffect(() => {
    const t = parseFloat(vpdTemp) || 25
    const h = parseFloat(vpdHumidity) || 60
    setVpdResult(calculateVPD(t, h))
  }, [vpdTemp, vpdHumidity])

  async function handleAdd() {
    startTransition(async () => {
      await addItem({
        item_type: form.item_type,
        item_name: form.item_name,
        quantity: form.quantity ? parseFloat(form.quantity) : null,
        unit: form.unit || null,
        purchase_price: form.purchase_price ? parseFloat(form.purchase_price) : null,
        storage_location: form.storage_location || null,
        expiry_date: form.expiry_date || null,
      })
      setShowAdd(false)
      setForm({ item_type: "seed", item_name: "", quantity: "", unit: "kg", purchase_price: "", storage_location: "", expiry_date: "" })
      await load()
    })
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this item?")) return
    startTransition(async () => { await deleteItem(id); await load() })
  }

  async function handleCreateBatch() {
    if (!batchForm.batchCode.trim() || !batchForm.cropVariety.trim()) return
    startTransition(async () => {
      await createNurseryBatch({
        batchCode: batchForm.batchCode.trim(),
        cropVariety: batchForm.cropVariety.trim(),
        trayType: batchForm.trayType,
        trayCount: parseInt(batchForm.trayCount) || 10,
        stage: batchForm.stage,
        targetDispatchDate: batchForm.targetDispatchDate || undefined,
        notes: batchForm.notes || undefined,
      })
      setShowAddBatch(false)
      setBatchForm({
        batchCode: "BATCH-" + Math.floor(1000 + Math.random() * 9000),
        cropVariety: "Tomato F1 Hybrid",
        trayType: "104_cell",
        trayCount: "25",
        stage: "sowing",
        targetDispatchDate: "",
        notes: ""
      })
      await load()
    })
  }

  async function handleAdvanceBatch(batchId: string, currentStage: string) {
    const order = ["sowing", "germination", "hardening", "ready_for_dispatch"]
    const nextIdx = order.indexOf(currentStage) + 1
    if (nextIdx >= order.length) return
    const nextStage = order[nextIdx]

    startTransition(async () => {
      await advanceNurseryBatchStage(batchId, nextStage)
      await load()
    })
  }

  async function handleDeleteBatch(id: string) {
    if (!confirm("Delete this propagation batch?")) return
    startTransition(async () => {
      await deleteNurseryBatch(id)
      await load()
    })
  }

  const filtered = filter === "all" ? items : items.filter(i => i.item_type === filter)
  const totalValue = items.reduce((s, i) => s + ((i.quantity || 0) * (i.purchase_price || 0)), 0)

  function getExpiryStatus(date: string | null): { label: string; color: string } {
    if (!date) return { label: "No expiry", color: "slate" }
    const diff = Math.ceil((new Date(date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    if (diff < 0) return { label: "Expired", color: "red" }
    if (diff < 30) return { label: `${diff}d left`, color: "amber" }
    return { label: "Fresh", color: "emerald" }
  }

  const typeInfo = (type: string) => INVENTORY_TYPES.find(t => t.value === type)

  if (loading) return <div className="flex items-center justify-center py-32"><Loader2 className="w-8 h-8 text-emerald-400 animate-spin" /></div>

  return (
    <div className="space-y-8 animate-fade-in-up">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-white flex items-center gap-4">
            <Package className="w-10 h-10 text-emerald-400" />
            Inventory & Nursery Operations
          </h1>
          <p className="text-slate-400 mt-2 text-lg font-light">
            Manage farm inputs, storage supplies, plug-tray seedling batches, and greenhouse microclimates.
          </p>
        </div>

        {activeTab === "storage" ? (
          <button onClick={() => setShowAdd(true)} className="btn-primary"><Plus className="w-5 h-5" />Add Item</button>
        ) : (
          <button onClick={() => setShowAddBatch(true)} className="btn-primary"><Plus className="w-5 h-5" />Register Batch</button>
        )}
      </header>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/[0.08] pb-4 flex-wrap">
        <button
          onClick={() => setActiveTab("storage")}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
            activeTab === "storage"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
          }`}
        >
          <Package className="w-4 h-4" />
          Farm Storage & Inputs ({items.length})
        </button>

        <button
          onClick={() => setActiveTab("nursery")}
          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
            activeTab === "nursery"
              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.15)]"
              : "bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]"
          }`}
        >
          <Sprout className="w-4 h-4" />
          Nursery Plug-Tray Batches & VPD ({batches.length})
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: STORAGE & SUPPLIES */}
      {/* ======================================================== */}
      {activeTab === "storage" && (
        <div className="space-y-6">
          {items.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Total Items</p>
                <p className="text-3xl font-bold text-white font-mono">{items.length}</p>
              </div>
              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Total Value</p>
                <p className="text-3xl font-bold text-emerald-400 font-mono">₹{totalValue.toLocaleString("en-IN")}</p>
              </div>
              <div className="bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] rounded-2xl p-6">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">Expiring Soon</p>
                <p className="text-3xl font-bold text-amber-400 font-mono">{items.filter(i => { const s = getExpiryStatus(i.expiry_date); return s.color === "amber" || s.color === "red" }).length}</p>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => setFilter("all")} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === "all" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-white/[0.03] text-slate-400 border border-white/[0.06] hover:bg-white/[0.06]"}`}>
              All ({items.length})
            </button>
            {INVENTORY_TYPES.map(t => {
              const count = items.filter(i => i.item_type === t.value).length
              return (
                <button key={t.value} onClick={() => setFilter(t.value)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === t.value ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-white/[0.03] text-slate-400 border border-white/[0.06] hover:bg-white/[0.06]"}`}>
                  {t.label} ({count})
                </button>
              )
            })}
          </div>

          {items.length === 0 ? (
            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-16 text-center shadow-2xl">
              <Package className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">Inventory empty</h2>
              <p className="text-slate-400 mb-4">Start tracking your farm supplies and harvested crops.</p>
              <button onClick={() => setShowAdd(true)} className="btn-primary"><Plus className="w-4 h-4" />Add First Item</button>
            </div>
          ) : (
            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl shadow-2xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.08]">
                    <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Item</th>
                    <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Type</th>
                    <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Qty</th>
                    <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Price</th>
                    <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Location</th>
                    <th className="text-left p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Expiry</th>
                    <th className="p-4"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item: any) => {
                    const expiry = getExpiryStatus(item.expiry_date)
                    const info = typeInfo(item.item_type)
                    return (
                      <tr key={item.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors group">
                        <td className="p-4 text-white font-medium">{item.item_name}</td>
                        <td className="p-4"><span className={`badge badge-${info?.color || "emerald"}`}>{info?.label || item.item_type}</span></td>
                        <td className="p-4 text-slate-300 font-mono">{item.quantity || "—"} {item.unit || ""}</td>
                        <td className="p-4 text-emerald-400 font-mono">{item.purchase_price ? `₹${item.purchase_price.toLocaleString("en-IN")}` : "—"}</td>
                        <td className="p-4 text-slate-400 text-sm">{item.storage_location || "—"}</td>
                        <td className="p-4">
                          <span className={`badge badge-${expiry.color}`}>
                            {expiry.color === "red" && <AlertTriangle className="w-3 h-3 inline mr-1" />}
                            {expiry.label}
                          </span>
                        </td>
                        <td className="p-4">
                          <button onClick={() => handleDelete(item.id)} className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: NURSERY PROPAGATION BATCHES & VPD CALCULATOR */}
      {/* ======================================================== */}
      {activeTab === "nursery" && (
        <div className="space-y-8">
          {/* Interactive VPD Greenhouse Calculator */}
          <div className="bg-gradient-to-br from-emerald-950/30 to-black/60 border border-emerald-500/20 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                  <Gauge className="w-7 h-7 text-emerald-400" />
                  Greenhouse Vapor Pressure Deficit (VPD) Engine
                </h2>
                <p className="text-slate-400 text-xs sm:text-sm mt-1">
                  Physics-based transpiration and stomatal conductance calculation for seedling nurseries.
                </p>
              </div>
              <span className={`badge ${vpdResult.zoneColor === "emerald" ? "badge-emerald" : vpdResult.zoneColor === "cyan" ? "badge-cyan" : vpdResult.zoneColor === "lime" ? "badge-lime" : "badge-red"}`}>
                {vpdResult.zoneLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Controls */}
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1.5">
                    <span>Air Temp: {vpdTemp}°C</span>
                    <Thermometer className="w-4 h-4 text-emerald-400" />
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="45"
                    step="0.5"
                    value={vpdTemp}
                    onChange={(e) => setVpdTemp(e.target.value)}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold text-cyan-400 uppercase tracking-widest mb-1.5">
                    <span>Relative Humidity: {vpdHumidity}%</span>
                    <Droplets className="w-4 h-4 text-cyan-400" />
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="95"
                    step="1"
                    value={vpdHumidity}
                    onChange={(e) => setVpdHumidity(e.target.value)}
                    className="w-full accent-cyan-500 cursor-pointer"
                  />
                </div>

                <div className="p-3 bg-black/40 rounded-xl border border-white/[0.05] text-xs text-slate-400 space-y-1">
                  <div className="flex justify-between"><span>Leaf Temp (Transpiring):</span><span className="text-slate-200 font-mono">{vpdResult.leafTempC}°C</span></div>
                  <div className="flex justify-between"><span>SVP Air:</span><span className="text-slate-200 font-mono">{vpdResult.svpAirKpa} kPa</span></div>
                  <div className="flex justify-between"><span>Actual Vapor Pressure:</span><span className="text-slate-200 font-mono">{vpdResult.vpAirKpa} kPa</span></div>
                </div>
              </div>

              {/* Main VPD Gauge Readout */}
              <div className="flex flex-col items-center justify-center p-6 bg-black/40 rounded-2xl border border-white/[0.08] text-center">
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Computed Leaf VPD</span>
                <p className="text-5xl font-black text-white font-mono my-2">{vpdResult.vpdKpa} <span className="text-xl text-emerald-400">kPa</span></p>
                <p className="text-xs text-slate-400">Target Range: 0.8 - 1.2 kPa</p>
                <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden mt-4">
                  <div
                    className={`h-full ${vpdResult.vpdKpa < 0.4 ? "bg-red-500" : vpdResult.vpdKpa <= 1.2 ? "bg-emerald-400" : vpdResult.vpdKpa <= 1.6 ? "bg-cyan-400" : "bg-amber-500"}`}
                    style={{ width: `${Math.min(100, (vpdResult.vpdKpa / 2.0) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Actionable Advice */}
              <div className="p-5 bg-white/[0.02] border border-white/[0.06] rounded-2xl flex flex-col justify-between">
                <div>
                  <span className="text-xs uppercase font-bold text-emerald-400 tracking-wider flex items-center gap-1.5 mb-2">
                    <ShieldCheck className="w-4 h-4" /> Nursery Microclimate Advisory
                  </span>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{vpdResult.actionableAdvice}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] text-slate-500">
                  Calibrated for plug-tray cell densities (50 to 209 cells).
                </div>
              </div>
            </div>
          </div>

          {/* Propagation Batches Table */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sprout className="w-5 h-5 text-emerald-400" />
                  Active Plug-Tray Batches ({batches.length})
                </h3>
                <p className="text-xs text-slate-400">Track seedling batches across Sowing, Germination, Hardening, and Dispatch.</p>
              </div>
              <button onClick={() => setShowAddBatch(true)} className="btn-primary text-xs">
                <Plus className="w-4 h-4" /> Register Batch
              </button>
            </div>

            {batches.length === 0 ? (
              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-16 text-center">
                <Sprout className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-white mb-2">No propagation batches registered</h3>
                <p className="text-slate-400 mb-6 text-sm">Register your seedling plug trays to monitor growth timelines and germination rates.</p>
                <button onClick={() => setShowAddBatch(true)} className="btn-primary">
                  <Plus className="w-4 h-4" /> Register First Batch
                </button>
              </div>
            ) : (
              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl shadow-2xl overflow-hidden">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/[0.08]">
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Batch Code</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Crop Variety</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Trays</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Sown Date</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Stage</th>
                      <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Action</th>
                      <th className="p-4"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {batches.map((b: any) => {
                      const stageObj = BATCH_STAGES.find(s => s.value === b.stage) || BATCH_STAGES[0]
                      return (
                        <tr key={b.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors group">
                          <td className="p-4 font-mono font-bold text-emerald-400">{b.batch_code}</td>
                          <td className="p-4 text-white font-medium">{b.crop_variety}</td>
                          <td className="p-4 text-slate-300 font-mono">{b.tray_count} trays ({b.tray_type})</td>
                          <td className="p-4 text-slate-400 text-sm">
                            {b.sowing_date ? new Date(b.sowing_date).toLocaleDateString("en-IN") : "—"}
                          </td>
                          <td className="p-4">
                            <span className={`badge ${stageObj.color}`}>{stageObj.label}</span>
                          </td>
                          <td className="p-4">
                            {b.stage !== "ready_for_dispatch" ? (
                              <button
                                onClick={() => handleAdvanceBatch(b.id, b.stage)}
                                disabled={isPending}
                                className="px-3 py-1 bg-white/[0.05] hover:bg-emerald-500/20 text-slate-300 hover:text-emerald-400 rounded-lg text-xs font-semibold border border-white/[0.1] transition-all flex items-center gap-1"
                              >
                                Advance Stage <ArrowRight className="w-3 h-3" />
                              </button>
                            ) : (
                              <span className="text-xs text-emerald-400 flex items-center gap-1 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Ready for Field
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            <button onClick={() => handleDeleteBatch(b.id)} className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODALS */}
      {/* ======================================================== */}

      {/* Add Item Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="border border-white/[0.1] rounded-3xl p-8 w-full max-w-lg shadow-2xl" style={{ backgroundColor: "var(--color-bg-elevated)" }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Add Inventory Item</h2>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Type *</label>
                  <select className="input-farm select-farm" value={form.item_type} onChange={e => setForm(f => ({ ...f, item_type: e.target.value }))}>
                    {INVENTORY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Item Name *</label>
                  <input type="text" className="input-farm" value={form.item_name} onChange={e => setForm(f => ({ ...f, item_name: e.target.value }))} placeholder="e.g. DAP Fertilizer" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Quantity</label>
                  <input type="number" className="input-farm" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} placeholder="50" />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Unit</label>
                  <select className="input-farm select-farm" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}>
                    <option value="kg">kg</option><option value="liters">liters</option><option value="bags">bags</option>
                    <option value="quintals">quintals</option><option value="pieces">pieces</option><option value="tons">tons</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Price ₹</label>
                  <input type="number" className="input-farm" value={form.purchase_price} onChange={e => setForm(f => ({ ...f, purchase_price: e.target.value }))} placeholder="1200" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Storage Location</label>
                  <input type="text" className="input-farm" value={form.storage_location} onChange={e => setForm(f => ({ ...f, storage_location: e.target.value }))} placeholder="Warehouse A" />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Expiry Date</label>
                  <input type="date" className="input-farm" value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button onClick={() => setShowAdd(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={handleAdd} disabled={!form.item_name || isPending} className="btn-primary flex-1 disabled:opacity-50">
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add Item
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Register Propagation Batch Modal */}
      {showAddBatch && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="border border-white/[0.1] rounded-3xl p-8 w-full max-w-lg shadow-2xl" style={{ backgroundColor: "var(--color-bg-elevated)" }}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Sprout className="w-6 h-6 text-emerald-400" />
                Register Nursery Plug Batch
              </h2>
              <button onClick={() => setShowAddBatch(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Batch Code *</label>
                  <input type="text" className="input-farm" value={batchForm.batchCode} onChange={e => setBatchForm(f => ({ ...f, batchCode: e.target.value }))} />
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Crop Variety *</label>
                  <input type="text" className="input-farm" value={batchForm.cropVariety} onChange={e => setBatchForm(f => ({ ...f, cropVariety: e.target.value }))} placeholder="e.g. Cabbage Pride F1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Tray Type</label>
                  <select className="input-farm select-farm" value={batchForm.trayType} onChange={e => setBatchForm(f => ({ ...f, trayType: e.target.value }))}>
                    <option value="50_cell">50 Cell Plug Tray</option>
                    <option value="104_cell">104 Cell Plug Tray</option>
                    <option value="209_cell">209 Cell Plug Tray</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Tray Count</label>
                  <input type="number" className="input-farm" value={batchForm.trayCount} onChange={e => setBatchForm(f => ({ ...f, trayCount: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Stage</label>
                  <select className="input-farm select-farm" value={batchForm.stage} onChange={e => setBatchForm(f => ({ ...f, stage: e.target.value }))}>
                    {BATCH_STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Target Dispatch Date</label>
                  <input type="date" className="input-farm" value={batchForm.targetDispatchDate} onChange={e => setBatchForm(f => ({ ...f, targetDispatchDate: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Batch Notes</label>
                <textarea className="input-farm min-h-[60px] resize-none" value={batchForm.notes} onChange={e => setBatchForm(f => ({ ...f, notes: e.target.value }))} placeholder="Seed lot number, substrate mix..." />
              </div>
            </div>
            <div className="flex gap-3 mt-8">
              <button onClick={() => setShowAddBatch(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={handleCreateBatch} disabled={!batchForm.cropVariety.trim() || isPending} className="btn-primary flex-1 disabled:opacity-50">
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Register Batch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
