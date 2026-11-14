/** Farm OS workspace navigation and dynamic persona filtering engine. Codex, 2026-10-28. */
import {
  LayoutDashboard,
  MapPinned,
  NotebookPen,
  Sparkles,
  ChartNoAxesCombined,
  Sprout,
  Landmark,
  PawPrint,
  Package,
  ScanLine,
  Settings,
  Orbit,
  FlaskConical,
  type LucideIcon,
} from 'lucide-react'

export type OperationalPersona =
  | 'personal_plants'
  | 'homestead_garden'
  | 'commercial_nursery'
  | 'broadacre_crops'
  | 'animal_husbandry'
  | 'mixed_operations'

export interface NavigationItem {
  href: string
  label: string
  icon: LucideIcon
  moduleId?: string
}

export interface NavigationGroup {
  label: string
  items: NavigationItem[]
}

export const rawNavigation: NavigationGroup[] = [
  {
    label: 'YOUR WORKSPACE',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, moduleId: 'overview' },
      { href: '/dashboard/farms', label: 'Farms & plots', icon: MapPinned, moduleId: 'farms' },
      { href: '/dashboard/daily-log', label: 'Field journal', icon: NotebookPen, moduleId: 'daily_log' },
      { href: '/dashboard/ai-chat', label: 'Farm assistant', icon: Sparkles, moduleId: 'ai_chat' },
    ],
  },
  {
    label: 'GROW & PLAN',
    items: [
      { href: '/dashboard/crop-guidance', label: 'Crop library', icon: Sprout, moduleId: 'crop_guidance' },
      { href: '/dashboard/market', label: 'Market prices', icon: ChartNoAxesCombined, moduleId: 'market' },
      { href: '/dashboard/yield', label: 'Yield outlook', icon: ChartNoAxesCombined, moduleId: 'yield' },
      { href: '/dashboard/schemes', label: 'Schemes & support', icon: Landmark, moduleId: 'schemes' },
      { href: '/dashboard/livestock', label: 'Livestock', icon: PawPrint, moduleId: 'livestock' },
      { href: '/dashboard/inventory', label: 'Inventory', icon: Package, moduleId: 'inventory' },
    ],
  },
  {
    label: 'EXPLORE THE LAB',
    items: [
      { href: '/dashboard/digital-twin', label: 'Digital twin', icon: Orbit, moduleId: 'digital_twin' },
      { href: '/dashboard/nano-management', label: 'Nano management', icon: FlaskConical, moduleId: 'nano_management' },
      { href: '/dashboard/ai-video', label: 'Crop diagnosis', icon: ScanLine, moduleId: 'ai_video' },
    ],
  },
]

export const DEFAULT_PERSONA_MODULES: Record<OperationalPersona, string[]> = {
  personal_plants: ['overview', 'daily_log', 'ai_chat', 'ai_video'],
  homestead_garden: ['overview', 'farms', 'daily_log', 'crop_guidance', 'ai_chat', 'ai_video', 'inventory'],
  commercial_nursery: ['overview', 'farms', 'daily_log', 'crop_guidance', 'inventory', 'ai_chat', 'ai_video', 'market', 'digital_twin'],
  broadacre_crops: ['overview', 'farms', 'daily_log', 'crop_guidance', 'market', 'yield', 'schemes', 'inventory', 'ai_chat', 'ai_video', 'digital_twin', 'nano_management'],
  animal_husbandry: ['overview', 'farms', 'daily_log', 'livestock', 'inventory', 'ai_chat', 'market', 'schemes'],
  mixed_operations: ['overview', 'farms', 'daily_log', 'crop_guidance', 'market', 'yield', 'schemes', 'livestock', 'inventory', 'digital_twin', 'nano_management', 'ai_video', 'ai_chat'],
}

export const PERSONA_DEFINITIONS: Record<OperationalPersona, { title: string; subtitle: string; scale: string }> = {
  personal_plants: {
    title: 'Personal Plants & Balcony Garden',
    subtitle: 'Houseplants, indoor herbs, and potted balcony care',
    scale: '1 – 30 pots / indoor containers',
  },
  homestead_garden: {
    title: 'Homestead & Urban Garden',
    subtitle: 'Raised beds, companion planting, and micro-production',
    scale: '0.1 – 2 acres / backyard beds',
  },
  commercial_nursery: {
    title: 'Commercial Nursery & Greenhouses',
    subtitle: 'Propagation plug trays, greenhouse microclimates, and wholesale inventory',
    scale: '1,000 – 500,000 seedlings / containers',
  },
  broadacre_crops: {
    title: 'Dedicated Crop Farming',
    subtitle: 'Cadastral fields, satellite NDVI, precision soil, and grain yield outlooks',
    scale: '10 – 5,000+ open-field acres',
  },
  animal_husbandry: {
    title: 'Animal Husbandry & Allied Sectors',
    subtitle: 'Livestock herds, poultry batches, aquaculture water metrics, and apiaries',
    scale: '10 – 10,000+ head, flocks, ponds, or hives',
  },
  mixed_operations: {
    title: 'Mixed Farm Operations',
    subtitle: 'Integrated circular agriculture uniting crops, livestock, compost, and bio-nutrients',
    scale: 'Multi-sector integrated estate',
  },
}

export const ALL_MODULES = [
  { id: 'farms', label: 'Farms & Plots', description: 'Field parcels, growing zones, and cadastral boundaries' },
  { id: 'daily_log', label: 'Field Journal', description: 'Daily observations, weather logs, and activity records' },
  { id: 'ai_chat', label: 'Farm Assistant', description: 'Conversational agronomist and autonomous operations advisor' },
  { id: 'crop_guidance', label: 'Crop Library', description: 'Regional cultivation guides and planting calendars' },
  { id: 'market', label: 'Market Prices', description: 'Live Mandi commodity prices and price trend analytics' },
  { id: 'yield', label: 'Yield Outlook', description: 'AI-driven harvest forecasts and revenue projections' },
  { id: 'schemes', label: 'Schemes & Support', description: 'Government agricultural subsidies and grants' },
  { id: 'livestock', label: 'Livestock & Animals', description: 'RFID animal records, herd health, and yield logs' },
  { id: 'inventory', label: 'Inventory', description: 'Fertilizers, seeds, pesticides, and tools stock' },
  { id: 'digital_twin', label: 'Digital Twin', description: 'Biological physics simulation engine' },
  { id: 'nano_management', label: 'Nano Management', description: 'Micro-dose application and soil nutrient chemistry' },
  { id: 'ai_video', label: 'Crop Diagnosis', description: 'Computer vision camera leaf diagnosis' },
]

export function getFilteredNavigation(
  persona: OperationalPersona = 'broadacre_crops',
  enabledModules?: string[]
): NavigationGroup[] {
  const allowed = new Set(
    enabledModules && enabledModules.length > 0
      ? [...enabledModules, 'overview']
      : DEFAULT_PERSONA_MODULES[persona] || DEFAULT_PERSONA_MODULES.broadacre_crops
  )

  return rawNavigation
    .map(group => ({
      ...group,
      items: group.items.filter(item => !item.moduleId || allowed.has(item.moduleId)),
    }))
    .filter(group => group.items.length > 0)
}

export function getFilteredWorkspaceLinks(
  persona: OperationalPersona = 'broadacre_crops',
  enabledModules?: string[]
): NavigationItem[] {
  const filtered = getFilteredNavigation(persona, enabledModules)
  return [
    ...filtered.flatMap(group => group.items),
    { href: '/dashboard/settings', label: 'Settings', icon: Settings },
  ]
}

// Backward compatibility exports
export const navigation = rawNavigation
export const workspaceLinks = [
  ...rawNavigation.flatMap(group => group.items),
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
]
