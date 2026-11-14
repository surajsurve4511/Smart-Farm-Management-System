import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  consumeAiBudget: vi.fn(),
}))

vi.mock('@/lib/auth', () => ({
  getCurrentUser: mocks.getCurrentUser,
}))

vi.mock('@/lib/rate-limit', () => ({
  consumeAiBudget: mocks.consumeAiBudget,
}))

import {
  generateContent,
  analyzeImageWithAI,
  generateDailyLogAnalysis,
  generateYieldPrediction,
  consultCropSpecialist,
} from '../../src/lib/gemini'

beforeEach(() => {
  vi.resetAllMocks()
})

describe('SEC-01: AI Server Action Session Auth & Rate-Limiting', () => {
  it('rejects unauthenticated calls to generateContent', async () => {
    mocks.getCurrentUser.mockResolvedValue(null)
    await expect(generateContent('hello')).rejects.toThrow('Unauthorized')
  })

  it('rejects unauthenticated calls to analyzeImageWithAI', async () => {
    mocks.getCurrentUser.mockResolvedValue(null)
    await expect(analyzeImageWithAI('base64data', 'image/jpeg', 'prompt')).rejects.toThrow('Unauthorized')
  })

  it('rejects unauthenticated calls to generateDailyLogAnalysis', async () => {
    mocks.getCurrentUser.mockResolvedValue(null)
    await expect(generateDailyLogAnalysis({
      plotName: 'Plot 1',
      crop: 'Wheat',
      cropStage: 'Vegetative',
      moisture: 30,
      temperature: 25,
      humidity: 60,
      rainfall: 0,
      notes: 'Sample note',
      pestObserved: false,
      diseaseObserved: false,
      activities: [],
    })).rejects.toThrow('Unauthorized')
  })

  it('rejects unauthenticated calls to generateYieldPrediction', async () => {
    mocks.getCurrentUser.mockResolvedValue(null)
    await expect(generateYieldPrediction({
      plotName: 'Plot 1',
      crop: 'Wheat',
      area: 5,
      cropStage: 'Flowering',
      historicalLogs: 'None',
    })).rejects.toThrow('Unauthorized')
  })

  it('rejects unauthenticated calls to consultCropSpecialist', async () => {
    mocks.getCurrentUser.mockResolvedValue(null)
    await expect(consultCropSpecialist({
      question: 'How to treat rust?',
      cropName: 'Wheat',
      specialistPersona: {
        name: 'Dr. Sharma',
        title: 'Senior Agronomist',
        institution: 'ICAR',
        region: 'North India',
        expertise: 'Cereal Pathology',
      },
      researchContext: 'Research findings...',
      farmerProfile: {
        state: 'Punjab',
      },
      ragContext: '',
      farmLogContext: '',
    })).rejects.toThrow('Unauthorized')
  })

  it('rejects calls when rate limit budget is exceeded', async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: 'user-1', email: 'user@example.com' })
    mocks.consumeAiBudget.mockReturnValue(false)
    await expect(generateContent('hello')).rejects.toThrow('Rate limit exceeded')
  })

  it('enforces 20 requests per minute sliding window and replenishes after expiry', async () => {
    const { consumeAiBudget } = await vi.importActual<typeof import('@/lib/rate-limit')>('@/lib/rate-limit')
    const userId = 'user-sliding-test-' + Date.now()
    const t0 = 1_000_000

    for (let i = 0; i < 20; i++) {
      expect(consumeAiBudget(userId, t0)).toBe(true)
    }
    // 21st request within the same 60s window is rejected
    expect(consumeAiBudget(userId, t0 + 10_000)).toBe(false)

    // After 60s window elapses, replenished
    expect(consumeAiBudget(userId, t0 + 60_001)).toBe(true)
  })
})
