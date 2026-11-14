/** Verify atomic parent-farm auto-provisioning and persona persistence in real PostgreSQL. */
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({ user: vi.fn() }))
vi.mock('@/lib/auth', () => ({ getCurrentUser: auth.user }))

import { pool, query } from '../../src/lib/db'
import { completeOnboardingAction, getOnboardingStateAction } from '../../src/app/onboarding/actions'

const alice = '11111111-1111-4111-8111-111111111111'
const bob = '22222222-2222-4222-8222-222222222222'

beforeAll(async () => {
  if (!process.env.FARM_SECURITY_TEST_DATABASE?.startsWith('farm_security_test_') || process.env.PGDATABASE !== process.env.FARM_SECURITY_TEST_DATABASE) {
    throw new Error('Disposable database required')
  }

  // Ensure base and onboarding tables exist in the disposable database
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT DEFAULT 'farmer'
    );

    CREATE TABLE IF NOT EXISTS farms (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      farmer_id UUID REFERENCES users(id),
      name TEXT,
      total_area_acres NUMERIC,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS plots (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      farm_id UUID REFERENCES farms(id),
      farmer_id UUID REFERENCES users(id),
      name TEXT,
      area_acres NUMERIC,
      current_crop TEXT,
      crop_stage TEXT,
      sowing_date DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    DO $$ BEGIN
      CREATE TYPE operational_persona_enum AS ENUM (
        'personal_plants',
        'homestead_garden',
        'commercial_nursery',
        'broadacre_crops',
        'animal_husbandry',
        'mixed_operations'
      );
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    ALTER TABLE users 
    ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS active_persona operational_persona_enum NOT NULL DEFAULT 'broadacre_crops';

    CREATE TABLE IF NOT EXISTS tenant_persona_settings (
      user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      active_persona operational_persona_enum NOT NULL DEFAULT 'broadacre_crops',
      operation_name TEXT,
      operation_scale TEXT,
      primary_focus TEXT,
      enabled_modules JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS personal_plants (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
      farmer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plant_nickname TEXT NOT NULL,
      species TEXT,
      pot_size_inches NUMERIC,
      light_exposure TEXT,
      watering_frequency_days INTEGER DEFAULT 7,
      last_watered_date DATE,
      health_status TEXT DEFAULT 'thriving',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS homestead_beds (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      farm_id UUID NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
      farmer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      bed_label TEXT NOT NULL,
      length_feet NUMERIC,
      width_feet NUMERIC,
      soil_mix TEXT,
      primary_crops TEXT[],
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `)
})

beforeEach(async () => {
  vi.clearAllMocks()
  await query('TRUNCATE users CASCADE')
  await query("INSERT INTO users (id, email, password_hash, full_name, onboarding_completed) VALUES ($1, 'alice@example.com', 'hash', 'Alice', FALSE), ($2, 'bob@example.com', 'hash', 'Bob', FALSE)", [alice, bob])
  auth.user.mockResolvedValue({ id: alice, email: 'alice@example.com' })
})

afterAll(async () => {
  await pool.end()
})

it('rejects unauthenticated attempts to complete onboarding', async () => {
  auth.user.mockResolvedValue(null)
  const result = await completeOnboardingAction({
    persona: 'personal_plants',
    operationName: 'My Balcony Garden',
  })
  expect(result).toHaveProperty('error')
  expect(result.error).toContain('Unauthorized')
})

it('atomically auto-provisions parent farm and seed plant without foreign-key deadlock (CODE-12)', async () => {
  // Alice has 0 farms currently
  const initialFarms = await query('SELECT * FROM farms WHERE farmer_id = $1', [alice])
  expect(initialFarms.rowCount).toBe(0)

  const result = await completeOnboardingAction({
    persona: 'personal_plants',
    operationName: 'Sunny Balcony',
    operationScale: '15 pots',
    primaryFocus: 'Ferns & Monsteras',
    initialSeed: {
      name: 'Monstera Deliciosa',
      detail: 'Window plant',
    },
  })

  expect(result).toHaveProperty('success', true)
  expect(result).toHaveProperty('farmId')

  // Verify parent farm was auto-provisioned
  const farmsAfter = await query('SELECT * FROM farms WHERE farmer_id = $1', [alice])
  expect(farmsAfter.rowCount).toBe(1)
  expect(farmsAfter.rows[0].name).toBe('Sunny Balcony')

  // Verify seed plant was inserted and linked to the auto-provisioned farm
  const plants = await query('SELECT * FROM personal_plants WHERE farmer_id = $1', [alice])
  expect(plants.rowCount).toBe(1)
  expect(plants.rows[0].farm_id).toBe(farmsAfter.rows[0].id)
  expect(plants.rows[0].plant_nickname).toBe('Monstera Deliciosa')

  // Verify user record reflects completion
  const userRow = await query('SELECT onboarding_completed, active_persona FROM users WHERE id = $1', [alice])
  expect(userRow.rows[0].onboarding_completed).toBe(true)
  expect(userRow.rows[0].active_persona).toBe('personal_plants')

  // Verify tenant persona settings
  const settings = await query('SELECT * FROM tenant_persona_settings WHERE user_id = $1', [alice])
  expect(settings.rowCount).toBe(1)
  expect(settings.rows[0].active_persona).toBe('personal_plants')
  expect(settings.rows[0].operation_name).toBe('Sunny Balcony')
})

it('atomically auto-provisions homestead raised bed for homestead_garden persona', async () => {
  const result = await completeOnboardingAction({
    persona: 'homestead_garden',
    operationName: 'Backyard Permaculture',
    operationScale: '0.5 acres',
    primaryFocus: 'Heirloom Tomatoes',
    initialSeed: {
      name: 'North Bed 1',
      detail: 'Tomatoes & Basil',
    },
  })

  expect(result.success).toBe(true)

  const beds = await query('SELECT * FROM homestead_beds WHERE farmer_id = $1', [alice])
  expect(beds.rowCount).toBe(1)
  expect(beds.rows[0].bed_label).toBe('North Bed 1')
})
