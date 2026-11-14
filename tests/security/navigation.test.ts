import { describe, expect, it } from 'vitest'
import {
  getFilteredNavigation,
  getFilteredWorkspaceLinks,
  DEFAULT_PERSONA_MODULES,
} from '../../src/lib/navigation'

describe('Adaptive Navigation Filtering', () => {
  it('correctly filters navigation for personal_plants persona', () => {
    const nav = getFilteredNavigation('personal_plants')
    const itemHrefs = nav.flatMap(g => g.items.map(i => i.href))

    expect(itemHrefs).toContain('/dashboard')
    expect(itemHrefs).toContain('/dashboard/daily-log')
    expect(itemHrefs).toContain('/dashboard/ai-chat')
    expect(itemHrefs).toContain('/dashboard/ai-video')

    // Suppressed modules
    expect(itemHrefs).not.toContain('/dashboard/farms')
    expect(itemHrefs).not.toContain('/dashboard/market')
    expect(itemHrefs).not.toContain('/dashboard/yield')
    expect(itemHrefs).not.toContain('/dashboard/schemes')
    expect(itemHrefs).not.toContain('/dashboard/livestock')
    expect(itemHrefs).not.toContain('/dashboard/nano-management')
  })

  it('correctly filters navigation for animal_husbandry persona', () => {
    const nav = getFilteredNavigation('animal_husbandry')
    const itemHrefs = nav.flatMap(g => g.items.map(i => i.href))

    expect(itemHrefs).toContain('/dashboard/livestock')
    expect(itemHrefs).toContain('/dashboard/inventory')
    expect(itemHrefs).toContain('/dashboard/market')
    expect(itemHrefs).not.toContain('/dashboard/yield')
    expect(itemHrefs).not.toContain('/dashboard/crop-guidance')
  })

  it('enables all modules for mixed_operations persona', () => {
    const nav = getFilteredNavigation('mixed_operations')
    const itemHrefs = nav.flatMap(g => g.items.map(i => i.href))

    expect(itemHrefs).toContain('/dashboard/farms')
    expect(itemHrefs).toContain('/dashboard/livestock')
    expect(itemHrefs).toContain('/dashboard/market')
    expect(itemHrefs).toContain('/dashboard/yield')
    expect(itemHrefs).toContain('/dashboard/digital-twin')
    expect(itemHrefs).toContain('/dashboard/nano-management')
  })

  it('respects user-customized enabled_modules override', () => {
    // A personal plants user who explicitly toggled on livestock and market
    const custom = ['overview', 'daily_log', 'livestock', 'market']
    const nav = getFilteredNavigation('personal_plants', custom)
    const itemHrefs = nav.flatMap(g => g.items.map(i => i.href))

    expect(itemHrefs).toContain('/dashboard/livestock')
    expect(itemHrefs).toContain('/dashboard/market')
    expect(itemHrefs).not.toContain('/dashboard/farms')
  })

  it('always includes Settings in workspace links', () => {
    const links = getFilteredWorkspaceLinks('personal_plants')
    expect(links.some(l => l.href === '/dashboard/settings')).toBe(true)
  })
})
