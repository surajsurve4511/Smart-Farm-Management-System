import { beforeEach, describe, expect, it, vi } from 'vitest'
import { consumeAiBudget } from '@/lib/rate-limit'

// Mock dependencies for gemini tests
const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  consumeAiBudget: vi.fn(),
  generateContent: vi.fn(),
}))

vi.mock('@/lib/auth', () => ({
  getCurrentUser: mocks.getCurrentUser,
}))

vi.mock('@/lib/rate-limit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/rate-limit')>()
  return {
    ...actual,
    consumeAiBudget: mocks.consumeAiBudget,
  }
})

vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: class {
      models = {
        generateContent: mocks.generateContent,
      }
    },
  }
})

import {
  generateContent,
  analyzeImageWithAI,
  generateDailyLogAnalysis,
  generateYieldPrediction,
  consultCropSpecialist,
} from '@/lib/gemini'

describe('EMPIRICAL CHALLENGE: SEC-01 AI Server Action Protection & Rate-Limiting', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.GEMINI_API_KEY = 'test-api-key'
    mocks.generateContent.mockResolvedValue({ text: 'AI response text' })
  })

  describe('Dimension 1: Authentication Boundary Enforcement', () => {
    const unauthCases = [
      { name: 'null session', value: null },
      { name: 'undefined session', value: undefined },
    ]

    for (const testCase of unauthCases) {
      it(`[${testCase.name}] generateContent rejects with Unauthorized`, async () => {
        mocks.getCurrentUser.mockResolvedValue(testCase.value)
        await expect(generateContent('test prompt')).rejects.toThrow(/Unauthorized/i)
        expect(mocks.generateContent).not.toHaveBeenCalled()
      })

      it(`[${testCase.name}] analyzeImageWithAI rejects with Unauthorized`, async () => {
        mocks.getCurrentUser.mockResolvedValue(testCase.value)
        await expect(analyzeImageWithAI('base64', 'image/png', 'prompt')).rejects.toThrow(/Unauthorized/i)
        expect(mocks.generateContent).not.toHaveBeenCalled()
      })

      it(`[${testCase.name}] generateDailyLogAnalysis rejects with Unauthorized`, async () => {
        mocks.getCurrentUser.mockResolvedValue(testCase.value)
        await expect(generateDailyLogAnalysis({
          plotName: 'Sector 4',
          crop: 'Rice',
          cropStage: 'Tillering',
          moisture: 45,
          temperature: 30,
          humidity: 70,
          rainfall: 5,
          notes: 'healthy',
          pestObserved: false,
          diseaseObserved: false,
          activities: ['weeding'],
        })).rejects.toThrow(/Unauthorized/i)
        expect(mocks.generateContent).not.toHaveBeenCalled()
      })

      it(`[${testCase.name}] generateYieldPrediction rejects with Unauthorized`, async () => {
        mocks.getCurrentUser.mockResolvedValue(testCase.value)
        await expect(generateYieldPrediction({
          plotName: 'Sector 4',
          crop: 'Rice',
          area: 2.5,
          cropStage: 'Tillering',
          historicalLogs: 'None',
        })).rejects.toThrow(/Unauthorized/i)
        expect(mocks.generateContent).not.toHaveBeenCalled()
      })

      it(`[${testCase.name}] consultCropSpecialist rejects with Unauthorized`, async () => {
        mocks.getCurrentUser.mockResolvedValue(testCase.value)
        await expect(consultCropSpecialist({
          question: 'Best NPK ratio?',
          cropName: 'Rice',
          specialistPersona: {
            name: 'Dr. Swaminathan',
            title: 'Agronomist',
            institution: 'IARI',
            region: 'South',
            expertise: 'Crops',
          },
          researchContext: 'Research',
          farmerProfile: { state: 'Karnataka' },
          ragContext: '',
          farmLogContext: '',
        })).rejects.toThrow(/Unauthorized/i)
        expect(mocks.generateContent).not.toHaveBeenCalled()
      })
    }

    it('rejects unauthenticated requests even if GEMINI_API_KEY is missing (fail-closed auth gate)', async () => {
      delete process.env.GEMINI_API_KEY
      mocks.getCurrentUser.mockResolvedValue(null)
      // Must throw Unauthorized, NOT "GEMINI_API_KEY is not configured"
      await expect(generateContent('hello')).rejects.toThrow(/Unauthorized: Not authenticated/i)
      expect(mocks.generateContent).not.toHaveBeenCalled()
    })

    it('propagates session lookup failure without exposing internal stack', async () => {
      mocks.getCurrentUser.mockRejectedValue(new Error('Session store offline'))
      await expect(generateContent('hello')).rejects.toThrow('Session store offline')
      expect(mocks.generateContent).not.toHaveBeenCalled()
    })
  })

  describe('Dimension 2: Internal Action Composition & Single-Metering (No Double-Charging)', () => {
    beforeEach(() => {
      mocks.getCurrentUser.mockResolvedValue({ id: 'user-meter-test', email: 'test@farm.local' })
      mocks.consumeAiBudget.mockReturnValue(true)
    })

    it('generateContent charges exactly 1 budget token', async () => {
      await generateContent('test')
      expect(mocks.consumeAiBudget).toHaveBeenCalledTimes(1)
      expect(mocks.consumeAiBudget).toHaveBeenCalledWith('user-meter-test')
    })

    it('analyzeImageWithAI charges exactly 1 budget token', async () => {
      await analyzeImageWithAI('data', 'image/jpeg', 'describe')
      expect(mocks.consumeAiBudget).toHaveBeenCalledTimes(1)
      expect(mocks.consumeAiBudget).toHaveBeenCalledWith('user-meter-test')
    })

    it('generateDailyLogAnalysis does NOT double-charge by calling generateContent internally', async () => {
      await generateDailyLogAnalysis({
        plotName: 'Plot 1',
        crop: 'Wheat',
        cropStage: 'Tillering',
        moisture: 30,
        temperature: 20,
        humidity: 50,
        rainfall: 0,
        notes: 'Good condition',
        pestObserved: false,
        diseaseObserved: false,
        activities: [],
      })
      expect(mocks.consumeAiBudget).toHaveBeenCalledTimes(1)
      expect(mocks.consumeAiBudget).toHaveBeenCalledWith('user-meter-test')
    })

    it('generateYieldPrediction does NOT double-charge by calling generateContent internally', async () => {
      await generateYieldPrediction({
        plotName: 'Plot 1',
        crop: 'Wheat',
        area: 3,
        cropStage: 'Grain filling',
        historicalLogs: 'Log sample',
      })
      expect(mocks.consumeAiBudget).toHaveBeenCalledTimes(1)
      expect(mocks.consumeAiBudget).toHaveBeenCalledWith('user-meter-test')
    })

    it('consultCropSpecialist does NOT double-charge by calling generateContent internally', async () => {
      await consultCropSpecialist({
        question: 'Pest attack?',
        cropName: 'Cotton',
        specialistPersona: {
          name: 'Dr. Rao',
          title: 'Consultant',
          institution: 'CICR',
          region: 'Central',
          expertise: 'Entomology',
        },
        researchContext: 'Context',
        farmerProfile: { state: 'Maharashtra' },
        ragContext: '',
        farmLogContext: '',
      })
      expect(mocks.consumeAiBudget).toHaveBeenCalledTimes(1)
      expect(mocks.consumeAiBudget).toHaveBeenCalledWith('user-meter-test')
    })
  })

  describe('Dimension 3: Real Rate-Limiter Sliding Window & Concurrency Probes', () => {
    // We import and test the actual rate-limiting implementation directly
    let realConsumeAiBudget: typeof consumeAiBudget

    beforeEach(async () => {
      const mod = await vi.importActual<typeof import('@/lib/rate-limit')>('@/lib/rate-limit')
      realConsumeAiBudget = mod.consumeAiBudget
    })

    it('allows exactly 20 calls within 60s and rejects the 21st call', () => {
      const uid = 'stress-user-20limit-' + Math.random()
      const t0 = 2_000_000

      for (let i = 1; i <= 20; i++) {
        const allowed = realConsumeAiBudget(uid, t0 + i * 100)
        expect(allowed).toBe(true)
      }

      // 21st call within 60s window must fail
      const blocked = realConsumeAiBudget(uid, t0 + 25_000)
      expect(blocked).toBe(false)
    })

    it('replenishes budget after the 60,000ms window expires', () => {
      const uid = 'stress-user-replenish-' + Math.random()
      const t0 = 3_000_000

      // Exhaust 20 tokens
      for (let i = 0; i < 20; i++) {
        expect(realConsumeAiBudget(uid, t0)).toBe(true)
      }
      expect(realConsumeAiBudget(uid, t0 + 10_000)).toBe(false)

      // Exactly at reset boundary (resetAt = t0 + 60,000)
      // At t0 + 60,000, bucket.resetAt <= now (60,000 <= 60,000) -> bucket is deleted and reset
      expect(realConsumeAiBudget(uid, t0 + 60_000)).toBe(true)
    })

    it('enforces multi-user isolation: user A exhausting budget does not starve user B', () => {
      const userA = 'user-isolated-A-' + Math.random()
      const userB = 'user-isolated-B-' + Math.random()
      const t0 = 4_000_000

      // Exhaust user A
      for (let i = 0; i < 20; i++) {
        expect(realConsumeAiBudget(userA, t0)).toBe(true)
      }
      expect(realConsumeAiBudget(userA, t0)).toBe(false)

      // User B should still have full quota of 20
      for (let i = 0; i < 20; i++) {
        expect(realConsumeAiBudget(userB, t0)).toBe(true)
      }
      expect(realConsumeAiBudget(userB, t0)).toBe(false)
    })

    it('handles simulated parallel concurrent requests without race condition', async () => {
      const uid = 'concurrent-user-' + Math.random()
      const t0 = 5_000_000

      // Simulate 50 simultaneous parallel asynchronous promises calling the budget
      const results = await Promise.all(
        Array.from({ length: 50 }).map(async () => realConsumeAiBudget(uid, t0))
      )

      const allowedCount = results.filter((r) => r === true).length
      const blockedCount = results.filter((r) => r === false).length

      expect(allowedCount).toBe(20)
      expect(blockedCount).toBe(30)
    })

    it('strictly enforces MAX_KEYS (10,000) ceiling against map memory exhaustion and evicts expired keys', () => {
      const t0 = 8_000_000
      // Register 10,000 distinct accounts
      for (let i = 0; i < 10_000; i++) {
        expect(realConsumeAiBudget(`mass-user-${i}`, t0)).toBe(true)
      }

      // The 10,001st user is rejected to protect from unbounded heap growth
      expect(realConsumeAiBudget('overflow-user-10001', t0)).toBe(false)

      // However, an already existing user can still consume their remaining quota
      expect(realConsumeAiBudget('mass-user-0', t0 + 1000)).toBe(true)

      // When the 60,000ms window expires, all 10,000 entries are evicted
      // and new users can register immediately
      expect(realConsumeAiBudget('overflow-user-10001', t0 + 60_000)).toBe(true)
    })
  })

  describe('Dimension 4: End-to-End Rejection on Rate Limit Depletion', () => {
    beforeEach(() => {
      mocks.getCurrentUser.mockResolvedValue({ id: 'user-rate-exhausted', email: 'exhausted@farm.local' })
      mocks.consumeAiBudget.mockReturnValue(false)
    })

    it('generateContent rejects and aborts before calling Gemini API', async () => {
      await expect(generateContent('prompt')).rejects.toThrow(/Rate limit exceeded/i)
      expect(mocks.generateContent).not.toHaveBeenCalled()
    })

    it('analyzeImageWithAI rejects and aborts before calling Gemini API', async () => {
      await expect(analyzeImageWithAI('base64', 'image/jpeg', 'prompt')).rejects.toThrow(/Rate limit exceeded/i)
      expect(mocks.generateContent).not.toHaveBeenCalled()
    })

    it('generateDailyLogAnalysis rejects and aborts before calling Gemini API', async () => {
      await expect(generateDailyLogAnalysis({
        plotName: 'Plot 1',
        crop: 'Wheat',
        cropStage: 'Vegetative',
        moisture: 30,
        temperature: 20,
        humidity: 50,
        rainfall: 0,
        notes: 'Good',
        pestObserved: false,
        diseaseObserved: false,
        activities: [],
      })).rejects.toThrow(/Rate limit exceeded/i)
      expect(mocks.generateContent).not.toHaveBeenCalled()
    })

    it('generateYieldPrediction rejects and aborts before calling Gemini API', async () => {
      await expect(generateYieldPrediction({
        plotName: 'Plot 1',
        crop: 'Wheat',
        area: 2,
        cropStage: 'Vegetative',
        historicalLogs: 'None',
      })).rejects.toThrow(/Rate limit exceeded/i)
      expect(mocks.generateContent).not.toHaveBeenCalled()
    })

    it('consultCropSpecialist rejects and aborts before calling Gemini API', async () => {
      await expect(consultCropSpecialist({
        question: 'Advice?',
        cropName: 'Cotton',
        specialistPersona: {
          name: 'Expert',
          title: 'Dr',
          institution: 'ICAR',
          region: 'West',
          expertise: 'Pests',
        },
        researchContext: '',
        farmerProfile: { state: 'Gujarat' },
        ragContext: '',
        farmLogContext: '',
      })).rejects.toThrow(/Rate limit exceeded/i)
      expect(mocks.generateContent).not.toHaveBeenCalled()
    })
  })
})
