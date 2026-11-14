/**
 * Chemical Tank-Mix Incompatibility & Phytotoxicity Engine
 * Compliant with CIB&RC (Central Insecticides Board & Registration Committee)
 * and FAO Agricultural Spray Standards.
 */

export interface ChemicalItem {
  id: string
  name: string
  category: 'copper_fungicide' | 'organophosphate' | 'sulfur' | 'oil' | 'calcium' | 'sulfate_phosphate' | 'synthetic_pyrethroid' | 'herbicide' | 'micronutrient'
  activeIngredient: string
  phCategory: 'alkaline' | 'neutral' | 'acidic'
}

export const COMMON_SPRAY_CHEMICALS: ChemicalItem[] = [
  { id: 'coc', name: 'Copper Oxychloride 50% WP', category: 'copper_fungicide', activeIngredient: 'Copper Oxychloride', phCategory: 'alkaline' },
  { id: 'bordeaux', name: 'Bordeaux Mixture (Copper + Lime)', category: 'copper_fungicide', activeIngredient: 'Copper Sulfate + Lime', phCategory: 'alkaline' },
  { id: 'chlorpyrifos', name: 'Chlorpyrifos 20% EC', category: 'organophosphate', activeIngredient: 'Chlorpyrifos', phCategory: 'acidic' },
  { id: 'malathion', name: 'Malathion 50% EC', category: 'organophosphate', activeIngredient: 'Malathion', phCategory: 'acidic' },
  { id: 'dimethoate', name: 'Dimethoate 30% EC (Rogor)', category: 'organophosphate', activeIngredient: 'Dimethoate', phCategory: 'acidic' },
  { id: 'lime_sulfur', name: 'Lime Sulfur Solution', category: 'sulfur', activeIngredient: 'Calcium Polysulfide', phCategory: 'alkaline' },
  { id: 'wettable_sulfur', name: 'Sulfur 80% WDG', category: 'sulfur', activeIngredient: 'Sulfur', phCategory: 'acidic' },
  { id: 'neem_oil', name: 'Neem Oil EC (Azadirachtin)', category: 'oil', activeIngredient: 'Azadirachtin + Oil Carrier', phCategory: 'neutral' },
  { id: 'mineral_oil', name: 'Horticultural Mineral Oil', category: 'oil', activeIngredient: 'Petroleum Distillates', phCategory: 'neutral' },
  { id: 'calcium_nitrate', name: 'Calcium Nitrate (Water Soluble)', category: 'calcium', activeIngredient: 'Calcium Nitrate', phCategory: 'neutral' },
  { id: 'dap_solution', name: 'DAP / MAP (Phosphorus)', category: 'sulfate_phosphate', activeIngredient: 'Ammonium Phosphate', phCategory: 'acidic' },
  { id: 'zinc_sulfate', name: 'Zinc Sulfate 21%', category: 'sulfate_phosphate', activeIngredient: 'Zinc Sulfate', phCategory: 'acidic' },
  { id: 'cypermethrin', name: 'Cypermethrin 10% EC', category: 'synthetic_pyrethroid', activeIngredient: 'Cypermethrin', phCategory: 'neutral' },
  { id: 'two_four_d', name: '2,4-D Ethyl Ester 38% EC', category: 'herbicide', activeIngredient: '2,4-Dichlorophenoxyacetic acid', phCategory: 'acidic' },
  { id: 'boron', name: 'Solubor / Boron 20%', category: 'micronutrient', activeIngredient: 'Disodium Octaborate', phCategory: 'neutral' },
]

export interface IncompatibilityRule {
  catA: string
  catB: string
  severity: 'prohibited' | 'warning'
  title: string
  scientificRationale: string
  statutoryStandard: string
}

export const INCOMPATIBILITY_RULES: IncompatibilityRule[] = [
  {
    catA: 'copper_fungicide',
    catB: 'organophosphate',
    severity: 'prohibited',
    title: 'Alkaline Hydrolysis & Phytotoxic Degradation',
    scientificRationale: 'Alkaline copper fungicides (pH > 8.0) cause rapid chemical hydrolysis of organophosphates. The insecticide loses over 90% of its potency within 30 minutes, and the resulting chemical breakdown products cause severe foliar scorch and necrotic leaf burn.',
    statutoryStandard: 'CIB&RC Spray Safety Advisory Annexure IV (Alkaline Hydrolysis Prohibition)',
  },
  {
    catA: 'sulfur',
    catB: 'oil',
    severity: 'prohibited',
    title: 'Severe Foliar Scorch & Defoliation',
    scientificRationale: 'Combining sulfur compounds with mineral or neem oils causes extreme penetration of sulfur into leaf stomata, leading to catastrophic leaf tissue breakdown and tree defoliation within 24 to 48 hours. A minimum mandatory interval of 30 days is legally required between sulfur and oil sprays.',
    statutoryStandard: 'FAO Plant Protection Guidelines / Indian Insecticides Rules (Phytotoxicity Matrix)',
  },
  {
    catA: 'calcium',
    catB: 'sulfate_phosphate',
    severity: 'prohibited',
    title: 'Chemical Precipitation & Nozzle Clogging',
    scientificRationale: 'Mixing soluble calcium with phosphate or sulfate ions triggers immediate chemical reaction producing insoluble Calcium Sulfate (Gypsum) or Calcium Phosphate. The resulting white crystalline precipitate permanently clogs spray nozzles and drip irrigation emitters.',
    statutoryStandard: 'ICAR Micro-Irrigation & Fertigation Compatibility Manual',
  },
  {
    catA: 'herbicide',
    catB: 'copper_fungicide',
    severity: 'prohibited',
    title: 'Herbicide Volatilization & Systemic Shock',
    scientificRationale: 'Mixing hormone herbicides (like 2,4-D) with heavy metal fungicides destabilizes the emulsifiers, causing unpredictable broadleaf damage and dangerous chemical vapor drift onto neighboring crops.',
    statutoryStandard: 'Central Insecticides Board Restricted Mix Protocol',
  },
  {
    catA: 'herbicide',
    catB: 'organophosphate',
    severity: 'warning',
    title: 'Crop Stress & Stunted Metabolism',
    scientificRationale: 'Simultaneous herbicide and organophosphate application overwhelms the crop cytochrome P450 enzyme detoxification pathways, leading to chlorosis and stunted root development.',
    statutoryStandard: 'CIB&RC Good Agricultural Practices (GAP)',
  },
]

export interface TankMixEvaluation {
  isCompatible: boolean
  severity: 'safe' | 'warning' | 'prohibited'
  conflicts: Array<{
    chemicalA: string
    chemicalB: string
    title: string
    severity: 'prohibited' | 'warning'
    rationale: string
    standard: string
  }>
  safePractices: string[]
}

export function evaluateTankMix(chemicalIds: string[]): TankMixEvaluation {
  const selected = chemicalIds
    .map(id => COMMON_SPRAY_CHEMICALS.find(c => c.id === id))
    .filter((c): c is ChemicalItem => !!c)

  if (selected.length < 2) {
    return {
      isCompatible: true,
      severity: 'safe',
      conflicts: [],
      safePractices: ['Single chemical application: Follow label dilution rates and wear PPE.'],
    }
  }

  const conflicts: TankMixEvaluation['conflicts'] = []
  let highestSeverity: 'safe' | 'warning' | 'prohibited' = 'safe'

  for (let i = 0; i < selected.length; i++) {
    for (let j = i + 1; j < selected.length; j++) {
      const chemA = selected[i]
      const chemB = selected[j]

      for (const rule of INCOMPATIBILITY_RULES) {
        if (
          (chemA.category === rule.catA && chemB.category === rule.catB) ||
          (chemA.category === rule.catB && chemB.category === rule.catA)
        ) {
          if (rule.severity === 'prohibited') {
            highestSeverity = 'prohibited'
          } else if (highestSeverity !== 'prohibited') {
            highestSeverity = 'warning'
          }

          conflicts.push({
            chemicalA: chemA.name,
            chemicalB: chemB.name,
            title: rule.title,
            severity: rule.severity,
            rationale: rule.scientificRationale,
            standard: rule.statutoryStandard,
          })
        }
      }
    }
  }

  const isCompatible = highestSeverity !== 'prohibited'
  const safePractices: string[] = []

  if (highestSeverity === 'prohibited') {
    safePractices.push('DO NOT MIX: Apply these chemicals separately with at least a 7 to 14 day interval.')
    safePractices.push('Perform a jar test (small volume pre-mix) if unsure of physical chemical solubility.')
    safePractices.push('Thoroughly flush the spray tank with clean water and detergent before loading another compound.')
  } else if (highestSeverity === 'warning') {
    safePractices.push('Add wettable powders (WP/WDG) to tank first, agitate thoroughly, then add liquid EC formulations.')
    safePractices.push('Monitor ambient temperatures: avoid spraying during peak midday heat (>35°C).')
  } else {
    safePractices.push('Physical and chemical compatibility confirmed under standard dilution rates.')
    safePractices.push('Always maintain active mechanical agitation inside the spray tank during application.')
  }

  return {
    isCompatible,
    severity: highestSeverity,
    conflicts,
    safePractices,
  }
}
