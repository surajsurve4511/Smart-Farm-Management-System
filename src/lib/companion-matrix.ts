/**
 * Homestead Garden Biological Companion Planting Matrix
 * Evaluates companion synergies and allelopathic / disease antagonisms
 * for polyculture raised beds.
 */

export interface CropCompanionProfile {
  name: string
  scientificName: string
  family: string
  synergies: string[]
  antagonisms: string[]
  growthHabit: string
  nutrientDemand: 'heavy' | 'moderate' | 'light' | 'nitrogen_fixer'
}

export const COMPANION_PROFILES: Record<string, CropCompanionProfile> = {
  Tomato: {
    name: 'Tomato',
    scientificName: 'Solanum lycopersicum',
    family: 'Solanaceae',
    synergies: ['Basil', 'Carrot', 'Marigold', 'Onion', 'Garlic', 'Lettuce'],
    antagonisms: ['Fennel', 'Potato', 'Cabbage', 'Broccoli', 'Corn', 'Walnut'],
    growthHabit: 'Tall / Vining',
    nutrientDemand: 'heavy',
  },
  Basil: {
    name: 'Basil',
    scientificName: 'Ocimum basilicum',
    family: 'Lamiaceae',
    synergies: ['Tomato', 'Pepper', 'Eggplant', 'Oregano'],
    antagonisms: ['Rue', 'Fennel'],
    growthHabit: 'Bushy herb',
    nutrientDemand: 'moderate',
  },
  Carrot: {
    name: 'Carrot',
    scientificName: 'Daucus carota',
    family: 'Apiaceae',
    synergies: ['Rosemary', 'Lettuce', 'Radish', 'Tomato', 'Onion', 'Chives'],
    antagonisms: ['Fennel', 'Dill', 'Parsnip'],
    growthHabit: 'Taproot root vegetable',
    nutrientDemand: 'light',
  },
  Rosemary: {
    name: 'Rosemary',
    scientificName: 'Salvia rosmarinus',
    family: 'Lamiaceae',
    synergies: ['Carrot', 'Cabbage', 'Beans'],
    antagonisms: ['Fennel'],
    growthHabit: 'Woody aromatic shrub',
    nutrientDemand: 'light',
  },
  Fennel: {
    name: 'Fennel',
    scientificName: 'Foeniculum vulgare',
    family: 'Apiaceae',
    synergies: ['Dill'],
    antagonisms: ['Tomato', 'Carrot', 'Beans', 'Coriander', 'Eggplant', 'Pepper', 'Basil'],
    growthHabit: 'Tall aromatic herb',
    nutrientDemand: 'moderate',
  },
  Beans: {
    name: 'Beans',
    scientificName: 'Phaseolus vulgaris',
    family: 'Fabaceae',
    synergies: ['Corn', 'Cucumber', 'Carrot', 'Radish', 'Rosemary'],
    antagonisms: ['Onion', 'Garlic', 'Leeks', 'Shallots', 'Fennel'],
    growthHabit: 'Climbing or bush legume',
    nutrientDemand: 'nitrogen_fixer',
  },
  Onion: {
    name: 'Onion',
    scientificName: 'Allium cepa',
    family: 'Amaryllidaceae',
    synergies: ['Tomato', 'Carrot', 'Lettuce', 'Beetroot', 'Cabbage'],
    antagonisms: ['Beans', 'Peas', 'Lentils', 'Asparagus'],
    growthHabit: 'Bulb',
    nutrientDemand: 'moderate',
  },
  Potato: {
    name: 'Potato',
    scientificName: 'Solanum tuberosum',
    family: 'Solanaceae',
    synergies: ['Beans', 'Corn', 'Cabbage', 'Marigold'],
    antagonisms: ['Tomato', 'Eggplant', 'Fennel', 'Cucumber', 'Sunflower'],
    growthHabit: 'Tuber',
    nutrientDemand: 'heavy',
  },
  Cabbage: {
    name: 'Cabbage',
    scientificName: 'Brassica oleracea',
    family: 'Brassicaceae',
    synergies: ['Onion', 'Beetroot', 'Celery', 'Mint', 'Rosemary'],
    antagonisms: ['Tomato', 'Strawberries', 'Pole Beans'],
    growthHabit: 'Head forming vegetable',
    nutrientDemand: 'heavy',
  },
  Marigold: {
    name: 'Marigold',
    scientificName: 'Tagetes erecta',
    family: 'Asteraceae',
    synergies: ['Tomato', 'Eggplant', 'Potato', 'Cucumber', 'Melon'],
    antagonisms: ['Beans'],
    growthHabit: 'Flowering pest-deterrent herb',
    nutrientDemand: 'light',
  },
}

export interface CompanionReport {
  score: number // 0 to 100
  synergies: Array<{ cropA: string; cropB: string; benefit: string }>
  antagonisms: Array<{ cropA: string; cropB: string; warning: string; severity: 'critical' | 'moderate' }>
  recommendations: string[]
}

export function evaluateBedCompanions(selectedCrops: string[]): CompanionReport {
  const crops = [...new Set(selectedCrops.filter(c => COMPANION_PROFILES[c]))]

  if (crops.length < 2) {
    return {
      score: 100,
      synergies: [],
      antagonisms: [],
      recommendations: ['Add at least two companion crops to analyze biological synergy.'],
    }
  }

  const synergies: CompanionReport['synergies'] = []
  const antagonisms: CompanionReport['antagonisms'] = []

  for (let i = 0; i < crops.length; i++) {
    for (let j = i + 1; j < crops.length; j++) {
      const a = COMPANION_PROFILES[crops[i]]
      const b = COMPANION_PROFILES[crops[j]]

      // Check synergies
      if (a.synergies.includes(b.name) || b.synergies.includes(a.name)) {
        let benefit = 'Mutual beneficial polyculture pairing.'
        if ((a.name === 'Tomato' && b.name === 'Basil') || (a.name === 'Basil' && b.name === 'Tomato')) {
          benefit = 'Basil masks tomato scent from thrips & hornworms, and significantly improves fruit flavor.'
        } else if ((a.name === 'Carrot' && b.name === 'Rosemary') || (a.name === 'Rosemary' && b.name === 'Carrot')) {
          benefit = 'Rosemary volatile aromatic oils deter the carrot rust fly (Psila rosae).'
        } else if (a.family === 'Fabaceae' || b.family === 'Fabaceae') {
          benefit = 'Legume fixes atmospheric nitrogen into the soil rhizosphere, nourishing heavy feeder companions.'
        } else if (a.name === 'Marigold' || b.name === 'Marigold') {
          benefit = 'Marigold roots exude alpha-terthienyl, naturally suppressing harmful root-knot nematodes.'
        }
        synergies.push({ cropA: a.name, cropB: b.name, benefit })
      }

      // Check antagonisms
      if (a.antagonisms.includes(b.name) || b.antagonisms.includes(a.name)) {
        let warning = 'Antagonistic pairing. Allelopathic chemical competition or shared pest vulnerability.'
        let severity: 'critical' | 'moderate' = 'moderate'

        if (a.name === 'Fennel' || b.name === 'Fennel') {
          warning = 'CRITICAL: Fennel secretes allelopathic root exudates that severely stunt nightshades and legumes. Plant fennel in an isolated border bed.'
          severity = 'critical'
        } else if ((a.name === 'Tomato' && b.name === 'Potato') || (a.name === 'Potato' && b.name === 'Tomato')) {
          warning = 'CRITICAL: Solanaceae cross-vulnerability. Both crops rapidly exchange Phytophthora infestans (Late Blight) and Colorado potato beetles.'
          severity = 'critical'
        } else if ((a.family === 'Fabaceae' && (b.family === 'Amaryllidaceae' || b.name === 'Onion')) || (b.family === 'Fabaceae' && (a.family === 'Amaryllidaceae' || a.name === 'Onion'))) {
          warning = 'Allium sulfur compounds inhibit the beneficial Rhizobium bacteria on legume roots, preventing nitrogen fixation.'
          severity = 'moderate'
        }

        antagonisms.push({ cropA: a.name, cropB: b.name, warning, severity })
      }
    }
  }

  // Calculate score: base 100, +10 per synergy (max +20), -35 per critical antagonism, -15 per moderate antagonism
  let score = 100
  score += Math.min(20, synergies.length * 10)
  for (const ant of antagonisms) {
    score -= ant.severity === 'critical' ? 35 : 15
  }
  score = Math.max(0, Math.min(100, score))

  const recommendations: string[] = []
  if (antagonisms.length > 0) {
    recommendations.push('Separate incompatible pairs into distinct raised beds or alternate rows with barrier herbs.')
  }
  if (synergies.length > 0) {
    recommendations.push('Great polyculture design! Interplant companion flowers and herbs around the bed perimeter.')
  }

  return {
    score,
    synergies,
    antagonisms,
    recommendations,
  }
}
