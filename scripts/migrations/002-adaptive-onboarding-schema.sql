-- ============================================================================
-- Smart Farm OS: Migration 002 - Adaptive Persona & Onboarding Schema
-- ============================================================================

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

ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS active_persona operational_persona_enum NOT NULL DEFAULT 'broadacre_crops';

CREATE TABLE IF NOT EXISTS public.tenant_persona_settings (
    user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    active_persona operational_persona_enum NOT NULL DEFAULT 'broadacre_crops',
    operation_name TEXT,
    operation_scale TEXT,
    primary_focus TEXT,
    enabled_modules JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed domain tables for sub-personas
CREATE TABLE IF NOT EXISTS public.personal_plants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    plant_nickname TEXT NOT NULL,
    species TEXT,
    pot_size_inches NUMERIC,
    light_exposure TEXT,
    watering_frequency_days INTEGER DEFAULT 7,
    last_watered_date DATE,
    health_status TEXT DEFAULT 'thriving',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.homestead_beds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    bed_label TEXT NOT NULL,
    length_feet NUMERIC,
    width_feet NUMERIC,
    soil_mix TEXT,
    primary_crops TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.nursery_facilities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    facility_name TEXT NOT NULL,
    facility_type TEXT DEFAULT 'greenhouse',
    total_tray_capacity INTEGER DEFAULT 1000,
    vpd_target_kpa NUMERIC DEFAULT 1.0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
