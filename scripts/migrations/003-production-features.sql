-- ============================================================================
-- Smart Farm OS: Migration 003 - Production Features & Legal Safeguards
-- ============================================================================

-- 1. Commercial Nursery Plug-Tray Batch Propagation Ledger
CREATE TABLE IF NOT EXISTS public.nursery_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    facility_id UUID REFERENCES public.nursery_facilities(id) ON DELETE SET NULL,
    batch_code TEXT NOT NULL,
    crop_variety TEXT NOT NULL,
    tray_type TEXT DEFAULT '104_cell',
    tray_count INTEGER NOT NULL DEFAULT 10,
    sowing_date DATE NOT NULL DEFAULT CURRENT_DATE,
    stage TEXT NOT NULL DEFAULT 'sowing',
    target_dispatch_date DATE,
    germination_rate_percent NUMERIC DEFAULT 90,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Animal Husbandry Veterinary Treatments & Mandatory Drug Withdrawal Quarantine
CREATE TABLE IF NOT EXISTS public.veterinary_treatments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    livestock_id UUID NOT NULL REFERENCES public.livestock(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    treatment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    drug_name TEXT NOT NULL,
    drug_type TEXT DEFAULT 'antibiotic',
    dosage TEXT NOT NULL,
    withdrawal_period_days INTEGER NOT NULL DEFAULT 3,
    quarantine_until DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Chemical Tank-Mix Pre-Spray Safety Audits (CIB&RC Standards)
CREATE TABLE IF NOT EXISTS public.chemical_tank_mix_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    chemicals_selected TEXT[] NOT NULL,
    is_compatible BOOLEAN NOT NULL DEFAULT TRUE,
    severity TEXT NOT NULL DEFAULT 'safe',
    phytotoxicity_warning TEXT,
    statutory_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nursery_batches_farmer ON public.nursery_batches(farmer_id);
CREATE INDEX IF NOT EXISTS idx_nursery_batches_stage ON public.nursery_batches(stage);
CREATE INDEX IF NOT EXISTS idx_veterinary_treatments_livestock ON public.veterinary_treatments(livestock_id);
CREATE INDEX IF NOT EXISTS idx_veterinary_treatments_quarantine ON public.veterinary_treatments(quarantine_until);
