'use server'

import { query } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import type { OperationalPersona } from '@/lib/navigation'

export async function getDashboardData() {
  return getAdaptiveDashboardData()
}

export async function getAdaptiveDashboardData() {
  const user = await getCurrentUser()
  if (!user) throw new Error('Not authenticated')

  // Determine active persona
  let activePersona: OperationalPersona = 'broadacre_crops'
  try {
    const userRes = await query(
      'SELECT active_persona FROM public.users WHERE id = $1',
      [user.id]
    )
    if (userRes.rows[0]?.active_persona) {
      activePersona = userRes.rows[0].active_persona as OperationalPersona
    }
  } catch {
    // If active_persona column not present in schema, fallback
  }

  // Common queries for profile, recent logs, and chat count
  const profileRes = await query<{
    full_name: string
    state: string
    district: string | null
    farming_type: string
  }>(
    'SELECT full_name, state, district, farming_type FROM public.farmer_profiles WHERE id = $1',
    [user.id]
  )
  const profile = profileRes.rows[0]
    ? {
        full_name: profileRes.rows[0].full_name,
        state: profileRes.rows[0].state,
        district: profileRes.rows[0].district,
        farming_type: profileRes.rows[0].farming_type,
      }
    : null

  const logsRes = await query(
    `SELECT id, notes, weather_condition, temperature_celsius, pest_observed, disease_observed, ai_analysis, created_at
     FROM public.daily_logs
     WHERE farmer_id = $1
     ORDER BY created_at DESC
     LIMIT 10`,
    [user.id]
  )
  const recentLogs = logsRes.rows || []
  const alertCount = recentLogs.filter((l: any) => l.pest_observed || l.disease_observed).length
  const logCount = recentLogs.length

  const chatRes = await query(
    'SELECT COUNT(*)::int as count FROM public.chat_sessions WHERE farmer_id = $1',
    [user.id]
  )
  const chatCount = chatRes.rows[0]?.count || 0

  // Persona-scoped queries
  let farmCount = 0
  let plots: any[] = []
  let livestock: any[] = []
  let inventory: any[] = []
  let personalPlants: any[] = []
  let homesteadBeds: any[] = []
  let nurseryFacilities: any[] = []

  if (activePersona === 'personal_plants') {
    try {
      const plantsRes = await query(
        `SELECT id, plant_nickname, species, pot_size_inches, light_exposure, 
                watering_frequency_days, last_watered_date, health_status, created_at
         FROM public.personal_plants 
         WHERE farmer_id = $1 
         ORDER BY created_at DESC`,
        [user.id]
      )
      personalPlants = plantsRes.rows || []
    } catch {
      personalPlants = []
    }
  } else if (activePersona === 'homestead_garden') {
    const [farmsRes, bedsRes, plotsRes] = await Promise.all([
      query('SELECT COUNT(*)::int as count FROM public.farms WHERE farmer_id = $1', [user.id]),
      query('SELECT id, bed_label, length_feet, width_feet, soil_mix, primary_crops FROM public.homestead_beds WHERE farmer_id = $1 ORDER BY created_at DESC', [user.id]).catch(() => ({ rows: [] })),
      query('SELECT id, name, current_crop, crop_stage, area_acres FROM public.plots WHERE farmer_id = $1', [user.id]),
    ])
    farmCount = farmsRes.rows[0]?.count || 0
    homesteadBeds = bedsRes.rows || []
    plots = plotsRes.rows || []
  } else if (activePersona === 'commercial_nursery') {
    const [farmsRes, nurseryRes, invRes] = await Promise.all([
      query('SELECT COUNT(*)::int as count FROM public.farms WHERE farmer_id = $1', [user.id]),
      query('SELECT id, facility_name, facility_type, total_tray_capacity, vpd_target_kpa FROM public.nursery_facilities WHERE farmer_id = $1 ORDER BY created_at DESC', [user.id]).catch(() => ({ rows: [] })),
      query('SELECT id, item_type, purchase_price, quantity, expiry_date FROM public.inventory WHERE farmer_id = $1', [user.id]),
    ])
    farmCount = farmsRes.rows[0]?.count || 0
    nurseryFacilities = nurseryRes.rows || []
    inventory = invRes.rows || []
  } else if (activePersona === 'animal_husbandry') {
    const [farmsRes, liveRes, invRes] = await Promise.all([
      query('SELECT COUNT(*)::int as count FROM public.farms WHERE farmer_id = $1', [user.id]),
      query('SELECT id, count, current_market_rate, milk_yield_liters_per_day, health_status FROM public.livestock WHERE farmer_id = $1', [user.id]),
      query('SELECT id, item_type, purchase_price, quantity, expiry_date FROM public.inventory WHERE farmer_id = $1', [user.id]),
    ])
    farmCount = farmsRes.rows[0]?.count || 0
    livestock = liveRes.rows || []
    inventory = invRes.rows || []
  } else if (activePersona === 'mixed_operations') {
    const [farmsRes, plotsRes, liveRes, invRes, plantsRes, bedsRes, nurseryRes] = await Promise.all([
      query('SELECT COUNT(*)::int as count FROM public.farms WHERE farmer_id = $1', [user.id]),
      query('SELECT id, name, current_crop, crop_stage, area_acres FROM public.plots WHERE farmer_id = $1', [user.id]),
      query('SELECT id, count, current_market_rate, milk_yield_liters_per_day, health_status FROM public.livestock WHERE farmer_id = $1', [user.id]),
      query('SELECT id, item_type, purchase_price, quantity, expiry_date FROM public.inventory WHERE farmer_id = $1', [user.id]),
      query('SELECT id, plant_nickname, species, pot_size_inches, light_exposure, watering_frequency_days, last_watered_date, health_status FROM public.personal_plants WHERE farmer_id = $1 ORDER BY created_at DESC', [user.id]).catch(() => ({ rows: [] })),
      query('SELECT id, bed_label, length_feet, width_feet, soil_mix, primary_crops FROM public.homestead_beds WHERE farmer_id = $1 ORDER BY created_at DESC', [user.id]).catch(() => ({ rows: [] })),
      query('SELECT id, facility_name, facility_type, total_tray_capacity, vpd_target_kpa FROM public.nursery_facilities WHERE farmer_id = $1 ORDER BY created_at DESC', [user.id]).catch(() => ({ rows: [] })),
    ])
    farmCount = farmsRes.rows[0]?.count || 0
    plots = plotsRes.rows || []
    livestock = liveRes.rows || []
    inventory = invRes.rows || []
    personalPlants = plantsRes.rows || []
    homesteadBeds = bedsRes.rows || []
    nurseryFacilities = nurseryRes.rows || []
  } else {
    // broadacre_crops (default)
    const [farmsRes, plotsRes, liveRes, invRes] = await Promise.all([
      query('SELECT COUNT(*)::int as count FROM public.farms WHERE farmer_id = $1', [user.id]),
      query('SELECT id, name, current_crop, crop_stage, area_acres FROM public.plots WHERE farmer_id = $1', [user.id]),
      query('SELECT id, count, current_market_rate, milk_yield_liters_per_day, health_status FROM public.livestock WHERE farmer_id = $1', [user.id]),
      query('SELECT id, item_type, purchase_price, quantity, expiry_date FROM public.inventory WHERE farmer_id = $1', [user.id]),
    ])
    farmCount = farmsRes.rows[0]?.count || 0
    plots = plotsRes.rows || []
    livestock = liveRes.rows || []
    inventory = invRes.rows || []
  }

  // Calculate generic KPIs
  const plotCount = plots.length
  const totalArea = plots.reduce((s: number, p: any) => s + (parseFloat(p.area_acres) || 0), 0)
  const totalAnimals = livestock.reduce((s: number, l: any) => s + (l.count || 0), 0)
  const livestockValue = livestock.reduce((s: number, l: any) => s + (l.count || 0) * (parseFloat(l.current_market_rate) || 0), 0)
  const dailyMilk = livestock.reduce((s: number, l: any) => s + (l.count || 0) * (parseFloat(l.milk_yield_liters_per_day) || 0), 0)
  const inventoryItems = inventory.length
  const inventoryValue = inventory.reduce((s: number, i: any) => s + ((parseFloat(i.quantity) || 0) * (parseFloat(i.purchase_price) || 0)), 0)
  const activeCrops = [...new Set(plots.filter((p: any) => p.current_crop).map((p: any) => p.current_crop))].length
  const sickAnimals = livestock.filter((l: any) => l.health_status === 'sick' || l.health_status === 'under_treatment').length
  const expiringItems = inventory.filter((i: any) => {
    if (!i.expiry_date) return false
    return (new Date(i.expiry_date).getTime() - Date.now()) < 30 * 24 * 60 * 60 * 1000
  }).length

  // Calculate persona-specific KPIs
  const totalPlants = personalPlants.length
  const thrivingPlants = personalPlants.filter((p: any) => p.health_status === 'thriving' || !p.health_status).length
  const nowMs = Date.now()
  const needsWaterCount = personalPlants.filter((p: any) => {
    if (!p.last_watered_date) return true
    const daysSince = (nowMs - new Date(p.last_watered_date).getTime()) / (1000 * 60 * 60 * 24)
    return daysSince >= (p.watering_frequency_days || 7)
  }).length

  const totalBeds = homesteadBeds.length
  const totalBedAreaSqFt = homesteadBeds.reduce((sum: number, b: any) => sum + (parseFloat(b.length_feet) || 0) * (parseFloat(b.width_feet) || 0), 0)
  const companionCropsSet = new Set<string>()
  homesteadBeds.forEach((b: any) => {
    if (Array.isArray(b.primary_crops)) {
      b.primary_crops.forEach((c: string) => companionCropsSet.add(c))
    }
  })
  const companionCropsCount = companionCropsSet.size

  const totalFacilities = nurseryFacilities.length
  const totalTrayCapacity = nurseryFacilities.reduce((sum: number, f: any) => sum + (parseInt(f.total_tray_capacity) || 0), 0)
  const avgVpdTarget = totalFacilities > 0
    ? Number((nurseryFacilities.reduce((sum: number, f: any) => sum + (parseFloat(f.vpd_target_kpa) || 1.0), 0) / totalFacilities).toFixed(2))
    : 1.0

  return {
    activePersona,
    profile,
    kpis: {
      farmCount, plotCount, totalArea, totalAnimals, livestockValue,
      dailyMilk, inventoryItems, inventoryValue, alertCount, activeCrops,
      chatCount, logCount, sickAnimals, expiringItems,
      totalPlants, thrivingPlants, needsWaterCount,
      totalBeds, totalBedAreaSqFt, companionCropsCount,
      totalFacilities, totalTrayCapacity, avgVpdTarget,
    },
    recentLogs,
    plots: plots.map(plot => ({
      id: plot.id,
      name: plot.name,
      current_crop: plot.current_crop,
      crop_stage: plot.crop_stage,
      area_acres: Number(plot.area_acres) || 0,
    })),
    personalPlants: personalPlants.map(p => ({
      id: p.id,
      plant_nickname: p.plant_nickname,
      species: p.species || 'Unspecified variety',
      pot_size_inches: Number(p.pot_size_inches) || 0,
      light_exposure: p.light_exposure || 'Indirect bright',
      watering_frequency_days: p.watering_frequency_days || 7,
      last_watered_date: p.last_watered_date,
      health_status: p.health_status || 'thriving',
    })),
    homesteadBeds: homesteadBeds.map(b => ({
      id: b.id,
      bed_label: b.bed_label,
      length_feet: Number(b.length_feet) || 0,
      width_feet: Number(b.width_feet) || 0,
      soil_mix: b.soil_mix || 'Living compost blend',
      primary_crops: b.primary_crops || [],
    })),
    nurseryFacilities: nurseryFacilities.map(f => ({
      id: f.id,
      facility_name: f.facility_name,
      facility_type: f.facility_type || 'Greenhouse',
      total_tray_capacity: Number(f.total_tray_capacity) || 0,
      vpd_target_kpa: Number(f.vpd_target_kpa) || 1.0,
    })),
    livestockList: livestock.map(l => ({
      id: l.id,
      count: Number(l.count) || 0,
      current_market_rate: Number(l.current_market_rate) || 0,
      milk_yield_liters_per_day: Number(l.milk_yield_liters_per_day) || 0,
      health_status: l.health_status || 'healthy',
    })),
  }
}
