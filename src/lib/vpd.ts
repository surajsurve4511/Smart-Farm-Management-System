/**
 * Commercial Nursery Vapor Pressure Deficit (VPD) Calculator
 * Precision greenhouse microclimate calculations for seedling propagation and plug-tray hardening.
 */

export interface VpdResult {
  airTempC: number
  relativeHumidity: number
  leafTempC: number
  svpAirKpa: number
  vpAirKpa: number
  svpLeafKpa: number
  vpdKpa: number
  zone: 'danger_low' | 'rooting' | 'optimal' | 'hardening' | 'danger_high'
  zoneLabel: string
  zoneColor: 'red' | 'lime' | 'emerald' | 'cyan' | 'amber'
  actionableAdvice: string
}

export function calculateVPD(airTempC: number, relativeHumidity: number, leafOffsetC = 2.0): VpdResult {
  // Tetens equation for Saturation Vapor Pressure in kPa
  const svp = (tempC: number) => 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3))

  const svpAir = svp(airTempC)
  const vpAir = svpAir * (Math.max(0, Math.min(100, relativeHumidity)) / 100)
  const leafTempC = airTempC - leafOffsetC
  const svpLeaf = svp(leafTempC)
  const vpdKpa = Math.max(0, Number((svpLeaf - vpAir).toFixed(2)))

  let zone: VpdResult['zone'] = 'optimal'
  let zoneLabel = 'Optimal Vegetative Canopy'
  let zoneColor: VpdResult['zoneColor'] = 'emerald'
  let actionableAdvice = 'Microclimate is balanced. Active stomatal conductance and nutrient translocation.'

  if (vpdKpa < 0.4) {
    zone = 'danger_low'
    zoneLabel = 'Under-Transpiration & Fungal Hazard'
    zoneColor = 'red'
    actionableAdvice = 'Air is saturated; seedlings cannot transpire or uptake calcium. Botrytis and damping-off risk high. Run exhaust fans or raise temperature.'
  } else if (vpdKpa < 0.8) {
    zone = 'rooting'
    zoneLabel = 'Germination & Early Seedling Stage'
    zoneColor = 'lime'
    actionableAdvice = 'Ideal for tender germinating seeds and unrooted cuttings in plug trays. Low transpiration stress.'
  } else if (vpdKpa <= 1.2) {
    zone = 'optimal'
    zoneLabel = 'Peak Vegetative Growth'
    zoneColor = 'emerald'
    actionableAdvice = 'Optimal commercial growth zone. Maximum photosynthesis and vigorous root development.'
  } else if (vpdKpa <= 1.6) {
    zone = 'hardening'
    zoneLabel = 'Tray Hardening & Pre-Dispatch'
    zoneColor = 'cyan'
    actionableAdvice = 'Higher transpiration toughens cell walls. Excellent for pre-conditioning plug trays 3 days before field transplant.'
  } else {
    zone = 'danger_high'
    zoneLabel = 'Excessive Transpiration & Stomatal Shock'
    zoneColor = 'amber'
    actionableAdvice = 'High vapor demand forces stomata to close. Photosynthesis stops, seedlings wilt. Activate high-pressure foggers or shade cloth.'
  }

  return {
    airTempC,
    relativeHumidity,
    leafTempC: Number(leafTempC.toFixed(1)),
    svpAirKpa: Number(svpAir.toFixed(3)),
    vpAirKpa: Number(vpAir.toFixed(3)),
    svpLeafKpa: Number(svpLeaf.toFixed(3)),
    vpdKpa,
    zone,
    zoneLabel,
    zoneColor,
    actionableAdvice,
  }
}
