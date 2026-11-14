'use client'

import { useState, useRef, useEffect } from 'react'
import { CalendarPlus, Camera, Loader2, CheckCircle, Sprout, ChevronLeft, ChevronRight, X, Upload, Sparkles, Clock, MapPinned } from 'lucide-react'
import { FARM_ACTIVITIES } from '@/lib/constants'
import { createDailyLog, processDailyLog, getPlots, getDailyLogs } from './actions'
import { StatutoryDisclaimer } from '@/components/StatutoryDisclaimer'
import { FormattedText } from '@/components/FormattedText'
import Link from 'next/link'

type ViewMode = 'new' | 'history'
type PipelineEvent = { id: number; stage: string; status: string; message: string; model: string | null; created_at: string }
type PipelineSnapshot = { events: PipelineEvent[]; id: string; pipeline_status: string; ai_analysis: string | null; local_embedding_model: string | null; embedding_dimensions: number | null; embedding_preview: string | null }

async function loadPipelineSnapshot(logId: string): Promise<PipelineSnapshot> {
  const response = await fetch(`/api/daily-logs/${logId}/pipeline`, { cache: 'no-store' })
  if (!response.ok) throw new Error('Could not read the processing status')
  return response.json() as Promise<PipelineSnapshot>
}

async function fileToUpload(file: File) {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read image'))
    reader.onerror = () => reject(new Error('Could not read image'))
    reader.readAsDataURL(file)
  })
  return { name: file.name, mimeType: file.type, base64: dataUrl.split(',')[1] || '' }
}

const STEPS = ['Select Plot', 'Environment Data', 'Upload Photos', 'AI Analysis']

export default function DailyLogPage() {
  const [view, setView] = useState<ViewMode>('new')
  const [plots, setPlots] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [plotsLoading, setPlotsLoading] = useState(true)

  const [step, setStep] = useState(0)
  const [selectedPlot, setSelectedPlot] = useState<any>(null)
  const [form, setForm] = useState({
    moisture: '', weather: 'Sunny', temperature: '', humidity: '',
    rainfall: '', pestObserved: false, diseaseObserved: false,
    activities: [] as string[], notes: ''
  })
  const [images, setImages] = useState<File[]>([])
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState('')
  const [done, setDone] = useState(false)
  const [analysisReady, setAnalysisReady] = useState(false)
  const [pipelineEvents, setPipelineEvents] = useState<PipelineEvent[]>([])
  const [storedImages, setStoredImages] = useState<any[]>([])
  const [embeddingModel, setEmbeddingModel] = useState('')
  const [embeddingPreview, setEmbeddingPreview] = useState('')
  const [storedLogId, setStoredLogId] = useState('')
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const urls = images.map(image => URL.createObjectURL(image))
    setImagePreviews(urls)
    return () => urls.forEach(url => URL.revokeObjectURL(url))
  }, [images])

  useEffect(() => {
    async function load() {
      setPlotsLoading(true)
      try {
        const [p, l] = await Promise.all([getPlots(), getDailyLogs()])
        setPlots(p)
        setLogs(l)
      } catch { /* empty */ }
      setPlotsLoading(false)
    }
    load()
  }, [])

  const toggleActivity = (a: string) => {
    setForm(f => ({
      ...f,
      activities: f.activities.includes(a) ? f.activities.filter(x => x !== a) : [...f.activities, a]
    }))
  }

  const handleSubmit = async () => {
    setLoading(true)
    setPipelineEvents([])
    let activeLogId: string | null = null
    try {
      const payload = {
        plotId: selectedPlot?.id || null,
        plotName: selectedPlot?.name || 'Unknown Plot',
        crop: selectedPlot?.current_crop || null,
        cropStage: selectedPlot?.crop_stage || null,
        moisture: form.moisture ? parseFloat(form.moisture) : null,
        weather: form.weather,
        temperature: form.temperature ? parseFloat(form.temperature) : null,
        humidity: form.humidity ? parseFloat(form.humidity) : null,
        rainfall: form.rainfall ? parseFloat(form.rainfall) : null,
        pestObserved: form.pestObserved,
        diseaseObserved: form.diseaseObserved,
        activities: form.activities,
        notes: form.notes,
      }
      const encodedImages = await Promise.all(images.map(fileToUpload))
      const { logId } = await createDailyLog(payload, encodedImages)
      activeLogId = logId
      setStoredLogId(logId)
      const processing = processDailyLog(logId)
      let current = await loadPipelineSnapshot(logId)
      setPipelineEvents(current.events)
      while (current.pipeline_status === 'processing') {
        await new Promise(resolve => setTimeout(resolve, 700))
        current = await loadPipelineSnapshot(logId)
        setPipelineEvents(current.events)
      }
      await processing
      current = await loadPipelineSnapshot(logId)
      setPipelineEvents(current.events)
      setAnalysis(current.ai_analysis || 'The observation is saved, but the analysis is unavailable.')
      setAnalysisReady(current.pipeline_status === 'complete')
      setEmbeddingModel(current.local_embedding_model || '')
      setEmbeddingPreview(current.embedding_preview || '')
      const freshLogs = await getDailyLogs()
      setLogs(freshLogs)
      const saved = (freshLogs as any[]).find(log => log.id === logId)
      setStoredImages(saved?.images || [])
      setDone(true)
    } catch (err: unknown) {
      setAnalysis('The observation may be saved, but processing did not finish. Check the configured AI provider, then review the pipeline events.')
      if (err instanceof Error) setPipelineEvents(events => [...events, { id: Date.now(), stage: 'pipeline', status: 'failed', message: err.message, model: null, created_at: new Date().toISOString() }])
      if (activeLogId) {
        try {
          let current = await loadPipelineSnapshot(activeLogId)
          const deadline = Date.now() + 180_000
          while (current.pipeline_status === 'processing' && Date.now() < deadline) {
            setPipelineEvents(current.events)
            await new Promise(resolve => setTimeout(resolve, 700))
            current = await loadPipelineSnapshot(activeLogId)
          }
          setPipelineEvents(current.events)
          const freshLogs = await getDailyLogs()
          setLogs(freshLogs)
          setStoredImages(((freshLogs as any[]).find(log => log.id === activeLogId)?.images) || [])
          setAnalysis(current.ai_analysis || 'Your observation and images are stored. Some AI processing steps could not complete.')
          setEmbeddingModel(current.local_embedding_model || '')
          setEmbeddingPreview(current.embedding_preview || '')
        } catch { /* preserve the error summary if the database is also unavailable */ }
      }
      setDone(true)
    } finally {
      setLoading(false)
    }
  }

  const canNext = () => {
    if (step === 0) return !!selectedPlot
    return true
  }

  const resetForm = () => {
    setStep(0); setDone(false); setAnalysis(''); setSelectedPlot(null)
    setPipelineEvents([]); setStoredImages([]); setEmbeddingModel(''); setEmbeddingPreview(''); setStoredLogId('')
    setForm({ moisture: '', weather: 'Sunny', temperature: '', humidity: '', rainfall: '', pestObserved: false, diseaseObserved: false, activities: [], notes: '' })
    setImages([])
  }

  const loadDemoImage = async () => {
    const response = await fetch('/demo/melograno-malattia.jpg')
    if (!response.ok) return
    const file = new File([await response.blob()], 'melograno-malattia.jpg', { type: 'image/jpeg' })
    setImages(current => [...current.filter(image => image.name !== file.name), file].slice(0, 5))
  }

  if (plotsLoading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-white flex items-center gap-4">
            <CalendarPlus className="w-10 h-10 text-emerald-400" />
            Field journal
          </h1>
          <p className="text-slate-400 mt-2 text-lg font-light">Capture the everyday. Keep your observations, field work, and crop insights together.</p>
        </div>
        <div className="flex gap-2 bg-white/[0.03] p-1 rounded-xl border border-white/[0.08]">
          <button onClick={() => setView('new')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${view === 'new' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400 hover:text-white'}`}>
            <Sparkles className="w-4 h-4 inline mr-1" />New Log
          </button>
          <button onClick={() => setView('history')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${view === 'history' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400 hover:text-white'}`}>
            <Clock className="w-4 h-4 inline mr-1" />History ({logs.length})
          </button>
        </div>
      </header>

      <StatutoryDisclaimer domain="general" compact />

      {view === 'history' ? (
        /* Log History */
        <div className="space-y-4">
          {logs.length === 0 ? (
            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-16 text-center shadow-2xl">
              <Clock className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">No logs yet</h2>
              <p className="text-slate-400 mb-4">Start logging daily activities to build your AI knowledge base.</p>
              <button onClick={() => setView('new')} className="btn-primary">
                <Sparkles className="w-4 h-4" />
                Create First Log
              </button>
            </div>
          ) : (
            logs.map((log: any) => (
              <div key={log.id} className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-2xl p-6 shadow-lg">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-white font-semibold">{new Date(log.created_at).toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    <div className="flex gap-2 mt-1">
                      {log.weather_condition && <span className="badge badge-emerald">{log.weather_condition}</span>}
                      {log.temperature_celsius && <span className="text-xs text-slate-500">{log.temperature_celsius}°C</span>}
                      {log.humidity_percentage && <span className="text-xs text-slate-500">{log.humidity_percentage}% humidity</span>}
                      {log.pest_observed && <span className="badge badge-red">Pest</span>}
                      {log.disease_observed && <span className="badge badge-red">Disease</span>}
                    </div>
                  </div>
                </div>
                {log.activities_performed?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {log.activities_performed.map((a: string) => (
                      <span key={a} className="text-xs px-2 py-0.5 rounded-md bg-white/[0.05] text-slate-400">{a}</span>
                    ))}
                  </div>
                )}
                {log.notes && <p className="text-sm text-slate-300 mb-3">{log.notes}</p>}
                {(log.images || []).map((image: any) => <article key={image.id} className="grid sm:grid-cols-[7rem_1fr] gap-3 border-t border-white/[0.08] py-3">
                  <img src={`/api/daily-log-images/${image.id}`} alt={image.name} className="w-full aspect-square object-cover rounded-xl" loading="lazy" />
                  <div className="min-w-0"><p className="text-xs text-slate-400">{image.name} · {image.model || 'awaiting description'}</p>{image.description && <FormattedText className="text-sm text-slate-300 mt-2" text={image.description} />}</div>
                </article>)}
                {log.local_embedding_model && <details className="text-xs text-slate-500 mt-2"><summary className="cursor-pointer">Search vector stored · {log.local_embedding_model} ({log.embedding_dimensions} dimensions)</summary><code className="block mt-2 break-all">{log.embedding_preview}…</code></details>}
                {log.ai_analysis && (
                  <details className="group">
                    <summary className="text-xs font-semibold text-emerald-500 cursor-pointer hover:text-emerald-400">
                      <Sparkles className="w-3 h-3 inline mr-1" />AI Analysis
                    </summary>
                    <FormattedText className="ai-analysis-text mt-2 text-sm text-slate-400 bg-black/20 rounded-xl p-4" text={log.ai_analysis} />
                  </details>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        /* New Log Form */
        <>
          {plots.length === 0 ? (
            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-16 text-center shadow-2xl">
              <MapPinned className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">No plots found</h2>
              <p className="text-slate-400 mb-4">Add a farm and plots first to start logging activities.</p>
              <Link href="/dashboard/farms" className="btn-primary">
                <MapPinned className="w-4 h-4" />
                Go to My Farms
              </Link>
            </div>
          ) : (
            <>
              {/* Step Indicators */}
              <div className="flex items-center justify-center gap-2">
                {STEPS.map((s, i) => (
                  <div key={s} className="flex items-center gap-2">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                      i < step ? 'bg-emerald-500 text-black' :
                      i === step ? 'bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500' :
                      'bg-white/[0.05] text-slate-600 border border-white/[0.1]'
                    }`}>
                      {i < step ? '✓' : i + 1}
                    </div>
                    <span className={`text-xs font-medium hidden sm:block ${i === step ? 'text-emerald-400' : 'text-slate-500'}`}>{s}</span>
                    {i < STEPS.length - 1 && <div className={`w-12 h-[2px] ${i < step ? 'bg-emerald-500' : 'bg-white/[0.08]'}`} />}
                  </div>
                ))}
              </div>

              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-8 shadow-2xl min-h-[400px]">
                {step === 0 && (
                  <div>
                    <h2 className="text-xl font-bold text-white mb-6">Select Plot for Today&apos;s Log</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {plots.map((p: any) => (
                        <button
                          key={p.id}
                          onClick={() => setSelectedPlot(p)}
                          className={`p-6 rounded-2xl border text-left transition-all ${
                            selectedPlot?.id === p.id
                              ? 'bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                              : 'bg-white/[0.03] border-white/[0.06] hover:border-white/[0.15]'
                          }`}
                        >
                          <Sprout className={`w-8 h-8 mb-3 ${selectedPlot?.id === p.id ? 'text-emerald-400' : 'text-slate-500'}`} />
                          <h3 className="font-semibold text-white">{p.name}</h3>
                          <p className="text-sm text-slate-400">{p.area_acres || '—'} acres • {p.current_crop || 'No crop'}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <h2 className="text-xl font-bold text-white mb-6">Environment & Activity Data</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                      <div>
                        <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Soil Moisture %</label>
                        <input type="number" value={form.moisture} onChange={e => setForm(f => ({...f, moisture: e.target.value}))} className="input-farm" placeholder="65" />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Weather</label>
                        <select value={form.weather} onChange={e => setForm(f => ({...f, weather: e.target.value}))} className="input-farm select-farm">
                          {['Sunny', 'Cloudy', 'Rainy', 'Stormy', 'Windy', 'Foggy'].map(w => <option key={w}>{w}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Temperature °C</label>
                        <input type="number" value={form.temperature} onChange={e => setForm(f => ({...f, temperature: e.target.value}))} className="input-farm" placeholder="32" />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Humidity %</label>
                        <input type="number" value={form.humidity} onChange={e => setForm(f => ({...f, humidity: e.target.value}))} className="input-farm" placeholder="75" />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Rainfall mm</label>
                        <input type="number" value={form.rainfall} onChange={e => setForm(f => ({...f, rainfall: e.target.value}))} className="input-farm" placeholder="0" />
                      </div>
                    </div>

                    <div className="flex gap-6 mb-6">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <div className={`w-12 h-6 rounded-full transition-colors relative ${form.pestObserved ? 'bg-red-500' : 'bg-white/[0.1]'}`} onClick={() => setForm(f => ({...f, pestObserved: !f.pestObserved}))}>
                          <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${form.pestObserved ? 'translate-x-6' : 'translate-x-0.5'}`} />
                        </div>
                        <span className="text-sm text-slate-300">Pest Observed</span>
                      </label>
                      <label className="flex items-center gap-3 cursor-pointer">
                        <div className={`w-12 h-6 rounded-full transition-colors relative ${form.diseaseObserved ? 'bg-red-500' : 'bg-white/[0.1]'}`} onClick={() => setForm(f => ({...f, diseaseObserved: !f.diseaseObserved}))}>
                          <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${form.diseaseObserved ? 'translate-x-6' : 'translate-x-0.5'}`} />
                        </div>
                        <span className="text-sm text-slate-300">Disease Observed</span>
                      </label>
                    </div>

                    <div className="mb-6">
                      <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-3 block">Activities Performed</label>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {FARM_ACTIVITIES.map(a => (
                          <button key={a} onClick={() => toggleActivity(a)} className={`px-3 py-2 rounded-xl text-sm font-medium text-left transition-all ${
                            form.activities.includes(a)
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-white/[0.03] text-slate-400 border border-white/[0.06] hover:bg-white/[0.06]'
                          }`}>
                            {a}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-2 block">Notes</label>
                      <textarea value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} className="input-farm min-h-[100px] resize-none" placeholder="Any additional observations..." />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <h2 className="text-xl font-bold text-white mb-6">Upload Crop Photos</h2>
                    <div onClick={() => fileRef.current?.click()} className="border-2 border-dashed border-white/[0.1] hover:border-emerald-500/30 rounded-2xl p-12 text-center cursor-pointer transition-all">
                      <Upload className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                      <p className="text-slate-300 font-medium">Drop crop images here or click to browse</p>
                      <p className="text-xs text-slate-500 mt-2">Max 5 images • JPG, PNG, WebP • 2 MB each, 2.5 MB total</p>
                      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={e => { const files = Array.from(e.target.files || []).slice(0, 5); setImages(files) }} />
                    </div>
                    {images.length > 0 && (
                      <div className="grid grid-cols-5 gap-3 mt-4">
                        {images.map((img, i) => (
                          <div key={i} className="relative group rounded-xl overflow-hidden aspect-square bg-black/30">
                            {imagePreviews[i] && <img src={imagePreviews[i]} alt={`Selected farm image ${i + 1}`} className="w-full h-full object-cover" />}
                            <button onClick={() => setImages(imgs => imgs.filter((_, j) => j !== i))} className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <X className="w-3 h-3 text-white" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <button type="button" onClick={loadDemoImage} className="btn-ghost mt-4">Use provided pomegranate leaf demo</button>
                    <p className="text-xs text-slate-500 mt-4 flex items-center gap-1">
                      <Camera className="w-3 h-3" />
                      Images will be analyzed by Gemini Vision AI for pest & disease detection
                    </p>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    {loading ? (
                      <div className="flex flex-col items-center justify-center py-16 gap-4">
                        <Loader2 className="w-12 h-12 text-emerald-400 animate-spin" />
                        <p className="text-white font-semibold text-lg">Processing field log</p>
                        <p className="text-slate-500 text-sm">Gemini vision → farm analysis → vector embeddings → PostgreSQL</p>
                        <ol aria-live="polite" className="w-full max-w-2xl space-y-2 mt-3 text-left">
                          {pipelineEvents.map(event => <li key={event.id} className="rounded-xl border border-white/[0.08] bg-black/20 px-4 py-3 text-sm">
                            <span className={event.status === 'failed' ? 'text-red-400' : event.status === 'complete' ? 'text-emerald-400' : 'text-amber-300'}>{event.stage}</span>
                            <span className="text-slate-300"> · {event.message}</span>
                            {event.model && <span className="block text-xs text-slate-500 mt-1">{event.model}</span>}
                          </li>)}
                        </ol>
                      </div>
                    ) : done ? (
                      <div>
                        <div className="flex items-center gap-3 mb-6">
                          <CheckCircle className="w-8 h-8 text-emerald-400" />
                          <h2 className="text-xl font-bold text-white">{analysisReady ? 'Analysis Complete' : 'Observation Saved'}</h2>
                          <Sparkles className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="bg-black/30 border border-emerald-500/20 rounded-2xl p-6 mb-6">
                          <FormattedText className="analysis-result text-sm text-slate-300" text={analysis} />
                        </div>
                        <section className="rounded-2xl border border-white/[0.08] bg-black/20 p-5 mb-6">
                          <h3 className="font-semibold text-white mb-3">Stored in the farm knowledge base</h3>
                          <p className="text-sm text-slate-400 mb-3">PostgreSQL journal record · {embeddingModel ? `768-dimension vector via ${embeddingModel}` : 'embedding unavailable'}</p>
                          {storedLogId && <p className="text-xs text-slate-500 mb-3">Record ID · {storedLogId}</p>}
                          {embeddingPreview && <details className="text-xs text-slate-400 mb-4"><summary className="cursor-pointer text-emerald-400">Inspect stored vector sample (first values)</summary><code className="block mt-2 break-all rounded-lg bg-black/30 p-3">{embeddingPreview}…</code></details>}
                          <ol className="space-y-2 text-sm text-slate-400 mb-4">
                            {pipelineEvents.map(event => <li key={event.id}><span className="text-emerald-400">{event.stage}</span> — {event.message}{event.model ? ` (${event.model})` : ''}</li>)}
                          </ol>
                          {storedImages.map((image: any) => <article key={image.id} className="grid sm:grid-cols-[9rem_1fr] gap-4 border-t border-white/[0.08] py-4">
                            <img src={`/api/daily-log-images/${image.id}`} alt={image.name} className="w-full aspect-square object-cover rounded-xl" />
                            <div className="min-w-0"><p className="text-white text-sm font-medium">{image.name}</p><p className="text-xs text-emerald-400 mt-1">Description · {image.model || 'pending'}</p><FormattedText className="text-sm text-slate-400 mt-2" text={image.description || 'No image description stored.'} /></div>
                          </article>)}
                        </section>
                        <div className="flex gap-3">
                          <Link href="/dashboard" className="btn-primary">Return to Dashboard</Link>
                          <button onClick={resetForm} className="btn-ghost">Log Another</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-16 gap-4">
                        <Sparkles className="w-12 h-12 text-emerald-400" />
                        <p className="text-white font-semibold text-lg">Ready to Analyze</p>
                        <p className="text-slate-500 text-sm text-center">Click submit to send your log to Gemini AI for analysis and embed into the vector database.</p>
                        <button onClick={handleSubmit} className="btn-primary mt-4">Submit & Analyze</button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {!done && (
                <div className="flex justify-between">
                  <button onClick={() => setStep(s => s - 1)} disabled={step === 0} className="btn-ghost disabled:opacity-30">
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>
                  {step < 3 && (
                    <button onClick={() => setStep(s => s + 1)} disabled={!canNext()} className="btn-primary disabled:opacity-30">
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
