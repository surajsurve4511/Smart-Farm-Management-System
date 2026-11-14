'use client'

/** Data-backed adaptive farm overview with persona-specific views and KPIs. Codex, 2026-10-28. */
import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  ArrowUpRight,
  AlertTriangle,
  Building2,
  CalendarDays,
  Check,
  Droplets,
  Landmark,
  Leaf,
  MapPinned,
  NotebookPen,
  Package,
  PawPrint,
  Plus,
  RefreshCw,
  Sparkles,
  Sprout,
  ScanLine,
} from 'lucide-react'
import { getDashboardData } from './actions'
import { waterPersonalPlant } from './farms/plant-actions'
import { WeatherWidget } from '@/components/WeatherWidget'
import type { OperationalPersona } from '@/lib/navigation'

interface OverviewData {
  activePersona?: OperationalPersona
  profile: { full_name: string; district: string | null; state: string } | null
  kpis: {
    farmCount: number
    plotCount: number
    totalArea: number
    activeCrops: number
    alertCount: number
    totalAnimals: number
    inventoryItems: number
    totalPlants?: number
    thrivingPlants?: number
    needsWaterCount?: number
    totalBeds?: number
    totalBedAreaSqFt?: number
    companionCropsCount?: number
    totalFacilities?: number
    totalTrayCapacity?: number
    avgVpdTarget?: number
    dailyMilk?: number
    livestockValue?: number
    sickAnimals?: number
  }
  plots: { id: string; name: string; current_crop: string | null; crop_stage: string | null; area_acres: number }[]
  personalPlants?: { id: string; plant_nickname: string; species: string; pot_size_inches: number; light_exposure: string; watering_frequency_days: number; last_watered_date: string | null; health_status: string }[]
  homesteadBeds?: { id: string; bed_label: string; length_feet: number; width_feet: number; soil_mix: string; primary_crops: string[] }[]
  nurseryFacilities?: { id: string; facility_name: string; facility_type: string; total_tray_capacity: number; vpd_target_kpa: number }[]
  livestockList?: { id: string; count: number; current_market_rate: number; milk_yield_liters_per_day: number; health_status: string }[]
  recentLogs: { id: string; notes: string | null; weather_condition: string | null; pest_observed: boolean; disease_observed: boolean; created_at: string }[]
}

export default function DashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [wateringId, setWateringId] = useState<string | null>(null)

  const handleWaterPlant = async (plantId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setWateringId(plantId)
    try {
      await waterPersonalPlant(plantId)
      const fresh = await getDashboardData()
      setData(fresh as unknown as OverviewData)
    } catch (err) {
      console.error('Failed to water plant', err)
    } finally {
      setWateringId(null)
    }
  }

  useEffect(() => {
    let active = true
    getDashboardData()
      .then(result => {
        if (active) {
          setData(result as unknown as OverviewData)
          setError(false)
        }
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [attempt])

  if (error) {
    return (
      <div className="workspace-empty" role="alert">
        <AlertTriangle size={36} />
        <h1>Your farm overview couldn’t load.</h1>
        <p>Your records haven’t changed. Try connecting again in a moment.</p>
        <button
          className="button button-purple"
          onClick={() => {
            setError(false)
            setAttempt(value => value + 1)
          }}
        >
          <RefreshCw size={17} />
          Try again
        </button>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="overview-loading" role="status" aria-label="Loading your farm overview">
        <div className="skeleton loading-title" />
        <div className="skeleton loading-banner" />
        <div className="loading-stats">
          {[0, 1, 2, 3].map(i => (
            <div className="skeleton" key={i} />
          ))}
        </div>
        <span className="sr-only">Loading your farm overview</span>
      </div>
    )
  }

  const { kpis: k, profile, plots, recentLogs: logs, activePersona = 'broadacre_crops' } = data
  const firstName = profile?.full_name?.split(' ')[0] || 'grower'

  // Persona-adaptive copy and stats configuration
  let eyebrow = 'YOUR FARM, AT A GLANCE'
  let headingTitle = 'Let’s make room for growth'
  let welcomePill = '✳ A FRESH PERSPECTIVE, EVERY DAY'
  let welcomeTagline = 'Good things take care.'
  let welcomeDescription = 'Check in on your fields, capture a little progress, and make your next move a thoughtful one.'
  let actionButtonText = 'Log today’s activity'
  let actionButtonHref = '/dashboard/daily-log'

  let stats = [
    { label: 'Acres in your plots', value: k.totalArea.toLocaleString('en-IN', { maximumFractionDigits: 1 }), detail: `${k.farmCount} ${k.farmCount === 1 ? 'farm' : 'farms'} in your workspace`, icon: MapPinned, tone: 'mint', href: '/dashboard/farms' },
    { label: 'Growing spaces', value: String(k.plotCount).padStart(2, '0'), detail: 'Your registered plots', icon: Sprout, tone: 'lilac', href: '/dashboard/farms' },
    { label: 'Crop varieties', value: String(k.activeCrops).padStart(2, '0'), detail: 'Growing across your fields', icon: Leaf, tone: 'peach', href: '/dashboard/crop-guidance' },
    { label: 'Recorded alerts', value: String(k.alertCount).padStart(2, '0'), detail: 'In your 10 most recent logs', icon: AlertTriangle, tone: 'yellow', href: '/dashboard/daily-log' },
  ]

  if (activePersona === 'personal_plants') {
    eyebrow = 'PERSONAL BOTANICAL CARE, AT A GLANCE'
    headingTitle = 'Nurture every pot and petal'
    welcomePill = '✳ PERSONAL INDOOR & BALCONY CARE'
    welcomeTagline = 'Greenery thrives with gentle care.'
    welcomeDescription = 'Keep track of hydration schedules, sunlight exposure, and leaf vigor for your indoor companions.'
    actionButtonText = 'Log plant care'
    stats = [
      { label: 'Potted plants', value: String(k.totalPlants ?? 0).padStart(2, '0'), detail: 'Balcony & houseplant containers', icon: Sprout, tone: 'mint', href: '/dashboard/daily-log' },
      { label: 'Needs water', value: String(k.needsWaterCount ?? 0).padStart(2, '0'), detail: 'Scheduled for hydration today', icon: Droplets, tone: 'peach', href: '/dashboard/daily-log' },
      { label: 'Thriving health', value: String(k.thrivingPlants ?? 0).padStart(2, '0'), detail: 'Foliage in peak vitality', icon: Sparkles, tone: 'lilac', href: '/dashboard/daily-log' },
      { label: 'Care journal', value: String(logs.length).padStart(2, '0'), detail: 'Observations recorded', icon: NotebookPen, tone: 'yellow', href: '/dashboard/daily-log' },
    ]
  } else if (activePersona === 'homestead_garden') {
    eyebrow = 'HOMESTEAD GARDEN, AT A GLANCE'
    headingTitle = 'Cultivate abundance from living soil'
    welcomePill = '✳ HOMESTEAD & BACKYARD PRODUCE'
    welcomeTagline = 'Fresh harvests, row by row.'
    welcomeDescription = 'Manage your raised beds, companion interplanting, and kitchen garden rotation for maximum vitality.'
    actionButtonText = 'Log garden observation'
    stats = [
      { label: 'Garden beds', value: String(k.totalBeds ?? 0).padStart(2, '0'), detail: 'Active raised beds & plots', icon: Sprout, tone: 'mint', href: '/dashboard/farms' },
      { label: 'Bed surface', value: `${(k.totalBedAreaSqFt ?? 0).toLocaleString()} sq ft`, detail: 'Cultivated garden beds', icon: MapPinned, tone: 'lilac', href: '/dashboard/farms' },
      { label: 'Companion crops', value: String(k.companionCropsCount ?? 0).padStart(2, '0'), detail: 'Interplanted vegetables & herbs', icon: Leaf, tone: 'peach', href: '/dashboard/crop-guidance' },
      { label: 'Recorded alerts', value: String(k.alertCount).padStart(2, '0'), detail: 'From recent inspections', icon: AlertTriangle, tone: 'yellow', href: '/dashboard/daily-log' },
    ]
  } else if (activePersona === 'commercial_nursery') {
    eyebrow = 'COMMERCIAL NURSERY, AT A GLANCE'
    headingTitle = 'Scale propagation with precision'
    welcomePill = '✳ GREENHOUSES & PROPAGATION'
    welcomeTagline = 'Consistency drives commercial success.'
    welcomeDescription = 'Monitor greenhouse microclimates, plug tray counts, and wholesale seedling inventory.'
    actionButtonText = 'Log nursery batch'
    stats = [
      { label: 'Nursery facilities', value: String(k.totalFacilities ?? 0).padStart(2, '0'), detail: 'Greenhouses & shade tunnels', icon: Building2, tone: 'mint', href: '/dashboard/farms' },
      { label: 'Plug tray capacity', value: (k.totalTrayCapacity ?? 0).toLocaleString('en-IN'), detail: 'Total seedling capacity', icon: Sprout, tone: 'lilac', href: '/dashboard/inventory' },
      { label: 'Target VPD', value: `${k.avgVpdTarget ?? 1.0} kPa`, detail: 'Target greenhouse vapor pressure', icon: Sparkles, tone: 'peach', href: '/dashboard/digital-twin' },
      { label: 'Supplies in stock', value: String(k.inventoryItems ?? 0).padStart(2, '0'), detail: 'Trays, substrates & nutrients', icon: Package, tone: 'yellow', href: '/dashboard/inventory' },
    ]
  } else if (activePersona === 'animal_husbandry') {
    eyebrow = 'LIVESTOCK & HERD, AT A GLANCE'
    headingTitle = 'Care for your herds with confidence'
    welcomePill = '✳ ANIMAL HUSBANDRY & ALLIED SECTORS'
    welcomeTagline = 'Healthy herds, sustainable yields.'
    welcomeDescription = 'Track herd health, milk production, feed reserves, and veterinary interventions across your groups.'
    actionButtonText = 'Log livestock status'
    stats = [
      { label: 'Livestock count', value: String(k.totalAnimals ?? 0).padStart(2, '0'), detail: 'Registered animals & herds', icon: PawPrint, tone: 'mint', href: '/dashboard/livestock' },
      { label: 'Daily milk yield', value: `${(k.dailyMilk ?? 0).toFixed(1)} L`, detail: 'Recorded daily production', icon: Droplets, tone: 'lilac', href: '/dashboard/livestock' },
      { label: 'Herd valuation', value: `₹${(k.livestockValue ?? 0).toLocaleString('en-IN')}`, detail: 'Estimated livestock value', icon: Landmark, tone: 'peach', href: '/dashboard/livestock' },
      { label: 'Health alerts', value: String(k.sickAnimals ?? 0).padStart(2, '0'), detail: 'Under veterinary observation', icon: AlertTriangle, tone: 'yellow', href: '/dashboard/livestock' },
    ]
  }

  return (
    <div className="overview animate-fade-in">
      <header className="overview-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{headingTitle}<span className="purple-text">.</span></h1>
        </div>
        <span className="date-chip">
          <CalendarDays size={16} />
          {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      </header>

      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="welcome-pill"><span aria-hidden="true">✳</span> {welcomePill}</span>
          <h2>Hello, {firstName}<span aria-hidden="true"> ☀</span><br />{welcomeTagline}</h2>
          <p>{welcomeDescription}</p>
          <Link href={actionButtonHref} className="button button-lime">
            <Plus size={18} />
            {actionButtonText}
            <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="welcome-art">
          <Image src="/farm-landscape.svg" width={760} height={580} alt="Illustration of a flourishing farm" preload />
          <span className="welcome-location">
            <MapPinned size={15} />
            {[profile?.district, profile?.state].filter(Boolean).join(', ') || 'Your growing space'}
          </span>
        </div>
      </section>

      <div className="overview-stats">
        {stats.map(({ icon: Icon, ...stat }) => (
          <Link href={stat.href} key={stat.label} className={`stat-card tone-${stat.tone}`}>
            <div className="stat-top">
              <span>{stat.label}</span>
              <Icon size={20} />
            </div>
            <strong>{stat.value}</strong>
            <div className="stat-bottom">
              <span>{stat.detail}</span>
              <ArrowUpRight size={17} />
            </div>
          </Link>
        ))}
      </div>

      <div className="overview-middle">
        {/* Dynamic primary entity panel depending on persona */}
        {activePersona === 'personal_plants' ? (
          <section className="panel fields-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">POTTED FLORA & SUCCULENTS</span>
                <h2>Your potted greenery</h2>
              </div>
              <Link href="/dashboard/daily-log" className="text-link">Care logs <ArrowUpRight size={17} /></Link>
            </div>
            {data.personalPlants && data.personalPlants.length > 0 ? (
              <div className="plot-list">
                {data.personalPlants.slice(0, 5).map((plant, i) => (
                  <div className="plot-row flex items-center justify-between" key={plant.id}>
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`plot-symbol tone-${['mint', 'peach', 'lilac'][i % 3]}`}>
                        <Sprout size={27} />
                      </span>
                      <div className="plot-copy">
                        <strong>{plant.plant_nickname}</strong>
                        <small>{plant.species} · {plant.pot_size_inches}&quot; pot · {plant.light_exposure}</small>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`stage-chip capitalize ${plant.health_status === 'thriving' ? 'badge-emerald' : 'badge-amber'}`}>
                        {plant.health_status}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleWaterPlant(plant.id, e)}
                        disabled={wateringId === plant.id}
                        className="button button-lime text-xs py-1.5 px-3 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        data-testid="water-plant-button"
                        title="Log watering for today"
                      >
                        <Droplets size={14} />
                        {wateringId === plant.id ? 'Updating...' : 'Watered Today'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="inline-empty">
                <span className="empty-illustration"><Sprout size={38} /></span>
                <h3>A fresh green sanctuary starts here.</h3>
                <p>Add your first houseplant or balcony container to track watering cycles.</p>
                <Link href="/dashboard/daily-log" className="button button-purple">
                  <Plus size={17} />Add first plant note
                </Link>
              </div>
            )}
            <div className="fields-footer">
              <Check size={15} />
              <span>Attentive care today. Flourishing foliage tomorrow.</span>
            </div>
          </section>
        ) : activePersona === 'homestead_garden' ? (
          <section className="panel fields-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">HOMESTEAD BEDS & POLYCULTURE</span>
                <h2>Your garden beds</h2>
              </div>
              <Link href="/dashboard/farms" className="text-link">All beds <ArrowUpRight size={17} /></Link>
            </div>
            {data.homesteadBeds && data.homesteadBeds.length > 0 ? (
              <div className="plot-list">
                {data.homesteadBeds.slice(0, 3).map((bed, i) => (
                  <Link href="/dashboard/farms" className="plot-row" key={bed.id}>
                    <span className={`plot-symbol tone-${['mint', 'peach', 'lilac'][i % 3]}`}>
                      <Sprout size={27} />
                    </span>
                    <div className="plot-copy">
                      <strong>{bed.bed_label}</strong>
                      <small>{bed.length_feet}&apos; × {bed.width_feet}&apos; · {bed.soil_mix}</small>
                    </div>
                    <span className="stage-chip">
                      {bed.primary_crops.length ? bed.primary_crops.join(', ') : 'Ready for seed'}
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="inline-empty">
                <span className="empty-illustration"><Sprout size={38} /></span>
                <h3>Your kitchen garden starts here.</h3>
                <p>Register your first raised bed or polyculture plot.</p>
                <Link href="/dashboard/farms" className="button button-purple">
                  <Plus size={17} />Add raised bed
                </Link>
              </div>
            )}
            <div className="fields-footer">
              <Check size={15} />
              <span>Living soil, companion planting, and continuous harvest.</span>
            </div>
          </section>
        ) : activePersona === 'commercial_nursery' ? (
          <section className="panel fields-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">PROPAGATION & CONTROL</span>
                <h2>Your nursery facilities</h2>
              </div>
              <Link href="/dashboard/farms" className="text-link">All facilities <ArrowUpRight size={17} /></Link>
            </div>
            {data.nurseryFacilities && data.nurseryFacilities.length > 0 ? (
              <div className="plot-list">
                {data.nurseryFacilities.slice(0, 3).map((f, i) => (
                  <Link href="/dashboard/farms" className="plot-row" key={f.id}>
                    <span className={`plot-symbol tone-${['mint', 'peach', 'lilac'][i % 3]}`}>
                      <Building2 size={27} />
                    </span>
                    <div className="plot-copy">
                      <strong>{f.facility_name}</strong>
                      <small>{f.facility_type} · {f.total_tray_capacity.toLocaleString()} tray capacity</small>
                    </div>
                    <span className="stage-chip">
                      VPD {f.vpd_target_kpa} kPa
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="inline-empty">
                <span className="empty-illustration"><Building2 size={38} /></span>
                <h3>Scale seedling propagation.</h3>
                <p>Add your first greenhouse, shade tunnel, or plug bay.</p>
                <Link href="/dashboard/farms" className="button button-purple">
                  <Plus size={17} />Add facility
                </Link>
              </div>
            )}
            <div className="fields-footer">
              <Check size={15} />
              <span>Controlled microclimates produce uniform, vigorous seedlings.</span>
            </div>
          </section>
        ) : activePersona === 'animal_husbandry' ? (
          <section className="panel fields-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">HERD & ANIMAL HEALTH</span>
                <h2>Your livestock groups</h2>
              </div>
              <Link href="/dashboard/livestock" className="text-link">All animals <ArrowUpRight size={17} /></Link>
            </div>
            {data.livestockList && data.livestockList.length > 0 ? (
              <div className="plot-list">
                {data.livestockList.slice(0, 3).map((l, i) => (
                  <Link href="/dashboard/livestock" className="plot-row" key={l.id}>
                    <span className={`plot-symbol tone-${['mint', 'peach', 'lilac'][i % 3]}`}>
                      <PawPrint size={27} />
                    </span>
                    <div className="plot-copy">
                      <strong>{l.count} Animals</strong>
                      <small>Yield: {l.milk_yield_liters_per_day} L/day · Rate: ₹{l.current_market_rate}</small>
                    </div>
                    <span className="stage-chip capitalize">
                      {l.health_status}
                    </span>
                    <ArrowUpRight size={17} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="inline-empty">
                <span className="empty-illustration"><PawPrint size={38} /></span>
                <h3>Your herd ledger begins here.</h3>
                <p>Register your first cattle herd, poultry batch, or aquaculture pond.</p>
                <Link href="/dashboard/livestock" className="button button-purple">
                  <Plus size={17} />Add livestock group
                </Link>
              </div>
            )}
            <div className="fields-footer">
              <Check size={15} />
              <span>High animal welfare correlates with peak production yields.</span>
            </div>
          </section>
        ) : (
          <section className="panel fields-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">ROOTED IN YOUR EVERYDAY</span>
                <h2>Your growing spaces</h2>
              </div>
              <Link href="/dashboard/farms" className="text-link">All plots <ArrowUpRight size={17} /></Link>
            </div>
            {plots.length ? (
              <div className="plot-list">
                {plots.slice(0, 3).map((plot, i) => (
                  <Link href="/dashboard/farms" className="plot-row" key={plot.id}>
                    <span className={`plot-symbol tone-${['mint', 'peach', 'lilac'][i]}`}>
                      <Sprout size={27} />
                    </span>
                    <div className="plot-copy">
                      <strong>{plot.name}</strong>
                      <small>{plot.current_crop || 'Ready for a new crop'} · {plot.area_acres} acres</small>
                    </div>
                    <span className="stage-chip">{plot.crop_stage?.replaceAll('_', ' ') || 'Not set'}</span>
                    <ArrowUpRight size={17} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="inline-empty">
                <span className="empty-illustration"><Sprout size={38} /></span>
                <h3>A new beginning starts here.</h3>
                <p>Add your first farm and give your growing plans a home.</p>
                <Link href="/dashboard/farms" className="button button-purple">
                  <Plus size={17} />Add your first farm
                </Link>
              </div>
            )}
            <div className="fields-footer">
              <Check size={15} />
              <span>{plots.length ? 'A little attention today. A better picture tomorrow.' : 'Your farm, your pace. Start with the basics.'}</span>
            </div>
          </section>
        )}

        <WeatherWidget initialDistrict={profile?.district || undefined} />
      </div>

      <div className="overview-bottom">
        <section className="panel journal-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">THE LITTLE THINGS ADD UP</span>
              <h2>From your journal</h2>
            </div>
            <Link href="/dashboard/daily-log" className="text-link">View journal <ArrowUpRight size={17} /></Link>
          </div>
          {logs.length ? (
            <div className="journal-list">
              {logs.slice(0, 3).map(log => (
                <Link href="/dashboard/daily-log" key={log.id} className="journal-row">
                  <span className={`journal-icon ${log.pest_observed || log.disease_observed ? 'has-alert' : ''}`}>
                    <NotebookPen size={19} />
                  </span>
                  <div>
                    <strong>{log.notes || 'Observation recorded'}</strong>
                    <small>
                      {new Date(log.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} ·{' '}
                      {log.pest_observed || log.disease_observed
                        ? 'Needs a closer look'
                        : log.weather_condition || 'Daily check-in'}
                    </small>
                  </div>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="journal-empty">
              <NotebookPen size={28} />
              <div>
                <h3>Every season has a story.</h3>
                <p>Record your first observation to start yours.</p>
              </div>
              <Link href="/dashboard/daily-log" aria-label="Write your first journal entry">
                <Plus size={23} />
              </Link>
            </div>
          )}
        </section>

        <section className="assistant-card">
          <div className="assistant-card-top">
            <span><Sparkles size={25} /></span>
            <span className="assistant-label">YOUR GROWING COMPANION</span>
          </div>
          <h2>Big question?<br />Small doubt?<br /><em>Let’s talk it through.</em></h2>
          <p>Put your observations into perspective with your farm assistant.</p>
          <Link href="/dashboard/ai-chat" className="button button-light">
            Ask your assistant <ArrowRight size={18} />
          </Link>
        </section>
      </div>

      {/* Adaptive shortcuts depending on persona */}
      <section className="workspace-shortcuts" aria-label="More tools">
        {activePersona === 'personal_plants' ? (
          <>
            <Link href="/dashboard/daily-log">
              <span className="shortcut-dot tone-mint">✎</span>
              <div>
                <strong>Care journal</strong>
                <small>Log hydration & fertilizing</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
            <Link href="/dashboard/ai-video">
              <span className="shortcut-dot tone-peach">◎</span>
              <div>
                <strong>Leaf diagnosis</strong>
                <small>Scan foliage for deficiencies</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
            <Link href="/dashboard/ai-chat">
              <span className="shortcut-dot tone-lilac">✳</span>
              <div>
                <strong>Plant assistant</strong>
                <small>Instant botanical answers</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          </>
        ) : activePersona === 'commercial_nursery' ? (
          <>
            <Link href="/dashboard/inventory">
              <span className="shortcut-dot tone-mint">▦</span>
              <div>
                <strong>Nursery supplies</strong>
                <small>{k.inventoryItems} stock items</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
            <Link href="/dashboard/digital-twin">
              <span className="shortcut-dot tone-lilac">☵</span>
              <div>
                <strong>Greenhouse microclimate</strong>
                <small>Simulate VPD & light</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
            <Link href="/dashboard/market">
              <span className="shortcut-dot tone-peach">↗</span>
              <div>
                <strong>Wholesale market</strong>
                <small>Seedling price trends</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          </>
        ) : activePersona === 'animal_husbandry' ? (
          <>
            <Link href="/dashboard/livestock">
              <span className="shortcut-dot tone-lilac">✳</span>
              <div>
                <strong>Care for your livestock</strong>
                <small>{k.totalAnimals} animals recorded</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
            <Link href="/dashboard/schemes">
              <span className="shortcut-dot tone-peach">🏛</span>
              <div>
                <strong>Dairy & allied schemes</strong>
                <small>Subsidies & loan support</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
            <Link href="/dashboard/inventory">
              <span className="shortcut-dot tone-mint">▦</span>
              <div>
                <strong>Feed & medicine supplies</strong>
                <small>{k.inventoryItems} inventory entries</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          </>
        ) : (
          <>
            <Link href="/dashboard/market">
              <span className="shortcut-dot tone-peach">↗</span>
              <div>
                <strong>Know your market</strong>
                <small>Explore mandi prices</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
            <Link href="/dashboard/livestock">
              <span className="shortcut-dot tone-lilac">✳</span>
              <div>
                <strong>Care for your livestock</strong>
                <small>{k.totalAnimals} animals recorded</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
            <Link href="/dashboard/inventory">
              <span className="shortcut-dot tone-mint">▦</span>
              <div>
                <strong>Keep your supplies in view</strong>
                <small>{k.inventoryItems} inventory entries</small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          </>
        )}
      </section>
    </div>
  )
}

