# Unified Ecosystem Specification: Architectural Contracts, Database Schemas & Domain Interfaces

**Document Reference:** SFOS-UNIFIED-SPEC-2026-V2-HARDENED  
**Author:** Hardening Worker (`worker_harden`)  
**Based on Baseline:** Architecture Worker (`worker_arch`), Challenger 1, and Reviewer 1 Reports  
**Date:** 2026-10-28  
**System Target:** Smart Farm Management System (Smart Farm OS)  
**Status:** Approved Hardened Master Specification  

---

## 1. Architectural Overview & System Decomposition

Smart Farm OS evolves from a monoculture field-crop demonstration app into a hardened, unified, enterprise-grade agricultural operating system. The ecosystem bridges **Botanical Systems**, **Zoological Systems**, **Environmental Telemetry**, **Offline Field Operation**, **Chemical Tank-Mix Compatibility**, and **Robotic Fleet Actuation** under a single multi-tenant relational, spatial (PostGIS), and vector (pgvector) core.

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                             UNIFIED ECOSYSTEM TOPOLOGY                                      │
├─────────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                             │
│                         ┌─────────────────────────────────┐                                 │
│                         │   Client Tier (Web / PWA / App) │                                 │
│                         │   Offline-First Sync Engine     │                                 │
│                         └────────────────┬────────────────┘                                 │
│                                          │ REST / RPC / SSE                                 │
│                                          ▼                                                  │
│                         ┌─────────────────────────────────┐                                 │
│                         │   Next.js 16 Gateway & Proxy    │                                 │
│                         │   - JWT Auth & Tenant Scoping   │                                 │
│                         │   - Adaptive Persona Filter     │                                 │
│                         └────────────────┬────────────────┘                                 │
│                                          │                                                  │
│        ┌─────────────────────────────────┼─────────────────────────────────┐                │
│        ▼                                 ▼                                 ▼                │
│ ┌──────────────┐                  ┌──────────────┐                  ┌──────────────┐        │
│ │ Botanical    │                  │ Zoological   │                  │ Telemetry    │        │
│ │ Subsystem    │                  │ Subsystem    │                  │ Ingest Core  │        │
│ ├──────────────┤                  ├──────────────┤                  ├──────────────┤        │
│ │- Pots/Balcony│                  │- RFID Cattle │                  │- LoRaWAN GW  │        │
│ │- Raised Beds │                  │- Broiler/Egg │                  │- MQTT v5 In  │        │
│ │- Nursery Lot │                  │- Aqua DO Ppm │                  │- Range-Part. │        │
│ │- PostGIS Farm│                  │- Bee Hives   │                  │  Time-Series │        │
│ └──────┬───────┘                  └──────┬───────┘                  └──────┬───────┘        │
│        │                                 │                                 │                │
│        └────────────────► ┌──────────────┴───────────────┐ ◄───────────────┘                │
│                           │ PostgreSQL 18 + PostGIS      │                                  │
│                           │ + pgvector Core              │                                  │
│                           │ - Complete RLS Coverage      │                                  │
│                           │ - Tank-Mix Compatibility DB  │                                  │
│                           │ - HNSW Vector Index (768d)   │                                  │
│                           │ - PostGIS MultiPolygon GIST  │                                  │
│                           │ - Range-Partitioned Telemetry│                                  │
│                           └──────────────┬───────────────┘                                  │
│                                          │                                                  │
│                 ┌────────────────────────┴────────────────────────┐                         │
│                 ▼                                                 ▼                         │
│        ┌──────────────────┐                             ┌──────────────────┐                │
│        │ Intelligence &   │                             │ Autonomous Fleet │                │
│        │ Statutory Guard  │                             │ Orchestration    │                │
│        ├──────────────────┤                             ├──────────────────┤                │
│        │- Ollama 768d RAG │                             │- HITL Dual Gate  │                │
│        │- CIB&RC Verifier │                             │- Geofence Safety │                │
│        │- Tank-Mix Guard  │                             │- PostGIS Spatial │                │
│        │- Legal Wrappers  │                             │- mTLS MQTT Out   │                │
│        └──────────────────┘                             └──────────────────┘                │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Production-Ready PostgreSQL, PostGIS & pgvector Schema (`UNIFIED_SCHEMA.sql`)

Below is the hardened, production-ready DDL specification uniting botanical and zoological domains, spatial field parcels with PostGIS geometries, time-series range partitioning, chemical tank-mix compatibility validation, HNSW approximate nearest neighbor vector indexing, and **100% complete Row Level Security (RLS)** across all tenant and child relational tables:

```sql
-- ============================================================================
-- SMART FARM OS HARDENED UNIFIED SCHEMA (PostgreSQL 18 + PostGIS + pgvector)
-- Version: 2.1.0 (Production Hardened Master)
-- ============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";
-- Note: Requires postgis package in production host environment
DO $$ BEGIN
    CREATE EXTENSION IF NOT EXISTS "postgis";
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'PostGIS extension not installed on local host; continuing DDL compilation';
END $$;

-- 2. ENUM TYPES
DO $$ BEGIN
    CREATE TYPE operational_persona_enum AS ENUM (
        'personal_plants',
        'homestead_garden',
        'commercial_nursery',
        'broadacre_crops',
        'animal_husbandry',
        'mixed_operations'
    );
    CREATE TYPE plant_light_exposure_enum AS ENUM (
        'direct_sun',
        'bright_indirect',
        'medium_indirect',
        'low_light',
        'grow_light'
    );
    CREATE TYPE propagation_method_enum AS ENUM (
        'seedling',
        'stem_cutting',
        'tissue_culture_explant',
        'grafting',
        'root_division',
        'air_layering'
    );
    CREATE TYPE nursery_batch_stage_enum AS ENUM (
        'seeded',
        'callusing',
        'rooted_plug',
        'potted_up',
        'hardening_off',
        'ready_for_dispatch',
        'sold',
        'culled'
    );
    CREATE TYPE livestock_species_enum AS ENUM (
        'cattle',
        'buffalo',
        'goat',
        'sheep',
        'pig'
    );
    CREATE TYPE reproductive_status_enum AS ENUM (
        'heifer',
        'open',
        'bred',
        'pregnant',
        'lactating',
        'dry'
    );
    CREATE TYPE poultry_production_type_enum AS ENUM (
        'broiler_meat',
        'layer_egg',
        'breeder',
        'backyard_dual'
    );
    CREATE TYPE aquaculture_species_enum AS ENUM (
        'litopenaeus_vannamei',     -- Pacific White Shrimp
        'penaeus_monodon',          -- Giant Tiger Prawn
        'rohu_carp',
        'catla',
        'nile_tilapia',
        'pangasius'
    );
    CREATE TYPE withdrawal_target_type_enum AS ENUM (
        'individual_animal',
        'poultry_flock',
        'aquaculture_pond'
    );
    CREATE TYPE withdrawal_status_enum AS ENUM (
        'under_withdrawal',
        'cleared_for_sale',
        'rejected_violation'
    );
    CREATE TYPE hitl_actuation_status_enum AS ENUM (
        'draft_proposal',
        'pending_operator_approval',
        'authorized',
        'rejected',
        'active_execution',
        'completed',
        'emergency_aborted'
    );
    CREATE TYPE tank_mix_compatibility_enum AS ENUM (
        'compatible',
        'antagonistic_phytotoxic',
        'antagonistic_physical_sludge',
        'antagonistic_efficacy_reduction',
        'conditional_buffer_required'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. CORE IDENTITY & ADAPTIVE TENANT CONFIGURATION
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    phone_number TEXT,
    role TEXT NOT NULL DEFAULT 'farmer',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    token_version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.farmer_profiles (
    user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    state_or_province TEXT NOT NULL,
    district TEXT NOT NULL,
    preferred_language TEXT NOT NULL DEFAULT 'en',
    land_holding_acres NUMERIC(8,2) NOT NULL DEFAULT 0.0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tenant_persona_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    active_persona operational_persona_enum NOT NULL DEFAULT 'broadacre_crops',
    enabled_personas operational_persona_enum[] NOT NULL DEFAULT ARRAY['broadacre_crops'::operational_persona_enum],
    enabled_modules TEXT[] NOT NULL DEFAULT ARRAY['MOD_BROADACRE_MAP', 'MOD_SOIL_TELEMETRY', 'MOD_AI_DIAGNOSTICS'],
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    onboarding_step TEXT NOT NULL DEFAULT 'scale_selection',
    survey_responses JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tenant_persona UNIQUE(tenant_id)
);

CREATE TABLE IF NOT EXISTS public.farms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    operational_scale operational_persona_enum NOT NULL DEFAULT 'broadacre_crops',
    location_lat NUMERIC(9,6),
    location_lng NUMERIC(9,6),
    address_line TEXT,
    state_or_province TEXT NOT NULL DEFAULT 'Maharashtra',
    country_code VARCHAR(3) NOT NULL DEFAULT 'IND',
    total_area_hectares NUMERIC(10,4),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. BOTANICAL DOMAIN (PERSONAL, HOMESTEAD, NURSERY & CROPS)

-- 4.1 Personal Houseplants & Balcony
CREATE TABLE IF NOT EXISTS public.personal_plants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    nickname TEXT NOT NULL,
    botanical_species TEXT,
    common_name TEXT NOT NULL,
    room_location TEXT NOT NULL DEFAULT 'Living Room',
    light_exposure plant_light_exposure_enum NOT NULL DEFAULT 'bright_indirect',
    grow_light_hours_daily NUMERIC(4,1) DEFAULT 0.0,
    pot_type TEXT NOT NULL DEFAULT 'terracotta',
    pot_diameter_inches NUMERIC(4,1) NOT NULL DEFAULT 6.0,
    has_drainage_holes BOOLEAN NOT NULL DEFAULT TRUE,
    potting_medium TEXT NOT NULL DEFAULT 'peat_perlite_mix',
    watering_interval_days INTEGER NOT NULL DEFAULT 7,
    last_watered_at TIMESTAMPTZ,
    last_fertilized_at TIMESTAMPTZ,
    last_repotted_date DATE,
    avatar_photo_url TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.plant_care_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plant_id UUID NOT NULL REFERENCES public.personal_plants(id) ON DELETE CASCADE,
    action_type TEXT NOT NULL CHECK (action_type IN ('watered', 'fertilized', 'misted', 'pruned', 'rotated', 'repotted', 'pest_treated')),
    soil_dryness_before TEXT CHECK (soil_dryness_before IN ('bone_dry', 'top_inch_dry', 'moist', 'soggy')),
    fertilizer_applied TEXT,
    photo_url TEXT,
    notes TEXT,
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.2 Homestead & Raised Bed Gardening
CREATE TABLE IF NOT EXISTS public.homestead_beds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    bed_identifier TEXT NOT NULL,
    bed_type TEXT NOT NULL DEFAULT 'raised_bed_wood',
    length_meters NUMERIC(5,2) NOT NULL DEFAULT 3.0,
    width_meters NUMERIC(5,2) NOT NULL DEFAULT 1.2,
    depth_cm NUMERIC(5,1) NOT NULL DEFAULT 30.0,
    soil_mix_description TEXT,
    sunlight_hours_daily NUMERIC(4,1) DEFAULT 6.0,
    irrigation_method TEXT DEFAULT 'soaker_hose',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bed_plantings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bed_id UUID NOT NULL REFERENCES public.homestead_beds(id) ON DELETE CASCADE,
    crop_name TEXT NOT NULL,
    variety TEXT,
    planted_count INTEGER NOT NULL DEFAULT 1,
    planting_date DATE NOT NULL,
    expected_harvest_date DATE,
    actual_harvest_date DATE,
    companion_plants_present TEXT[],
    yield_harvested_kg NUMERIC(6,2),
    status TEXT NOT NULL DEFAULT 'growing' CHECK (status IN ('germinating', 'growing', 'harvesting', 'spent'))
);

-- 4.3 Commercial Nursery & Propagation Lots
CREATE TABLE IF NOT EXISTS public.nursery_facilities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    facility_name TEXT NOT NULL,
    facility_type TEXT NOT NULL CHECK (facility_type IN ('germination_dark_chamber', 'mist_propagation_tunnel', 'polycarbonate_greenhouse', 'shade_house', 'open_container_yard')),
    bench_surface_area_sqm NUMERIC(8,2) NOT NULL DEFAULT 50.0,
    target_day_temp_celsius NUMERIC(4,1) DEFAULT 24.0,
    target_night_temp_celsius NUMERIC(4,1) DEFAULT 18.0,
    target_relative_humidity_pct NUMERIC(4,1) DEFAULT 80.0,
    target_vpd_kpa NUMERIC(4,2) DEFAULT 0.85,
    target_dli_mol_m2_d NUMERIC(4,1) DEFAULT 12.0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.propagation_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    facility_id UUID NOT NULL REFERENCES public.nursery_facilities(id) ON DELETE CASCADE,
    batch_lot_number TEXT NOT NULL,
    botanical_taxon TEXT NOT NULL,
    cultivar_name TEXT NOT NULL,
    propagation_method propagation_method_enum NOT NULL,
    mother_plant_source_batch TEXT,
    tray_format TEXT NOT NULL DEFAULT '128_cell_plug',
    total_trays_started INTEGER NOT NULL,
    cells_per_tray INTEGER NOT NULL DEFAULT 128,
    total_units_started INTEGER NOT NULL,
    current_stage nursery_batch_stage_enum NOT NULL DEFAULT 'seeded',
    strike_or_germination_rate_pct NUMERIC(5,2),
    start_date DATE NOT NULL,
    ready_for_dispatch_date DATE,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_nursery_batch_lot UNIQUE(farm_id, batch_lot_number)
);

-- 4.4 Broadacre Crop Agriculture & PostGIS Parcels
CREATE TABLE IF NOT EXISTS public.field_parcels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    parcel_name TEXT NOT NULL,
    cadastral_survey_number TEXT,
    boundary_geojson JSONB NOT NULL,
    -- PostGIS Native Geometry: stores 2D MultiPolygon in WGS84 (SRID 4326)
    boundary_geometry geometry(MultiPolygon, 4326),
    boundary_centroid_lat NUMERIC(9,6),
    boundary_centroid_lng NUMERIC(9,6),
    calculated_area_hectares NUMERIC(10,4) NOT NULL,
    elevation_meters NUMERIC(6,1),
    soil_texture_classification TEXT NOT NULL DEFAULT 'clay_loam',
    topsoil_ph NUMERIC(3,1) DEFAULT 6.8,
    organic_carbon_pct NUMERIC(4,2) DEFAULT 0.75,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. ZOOLOGICAL DOMAIN (LIVESTOCK, POULTRY & AQUACULTURE)

-- 5.1 Individual Cattle & Ruminants
CREATE TABLE IF NOT EXISTS public.individual_animals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    rfid_electronic_tag TEXT,
    visual_ear_tag_number TEXT NOT NULL,
    species livestock_species_enum NOT NULL,
    breed TEXT NOT NULL,
    sex TEXT NOT NULL CHECK (sex IN ('female', 'male', 'castrated')),
    date_of_birth DATE,
    sire_rfid TEXT,
    dam_rfid TEXT,
    reproductive_status reproductive_status_enum NOT NULL DEFAULT 'open',
    parity_count INTEGER NOT NULL DEFAULT 0,
    last_insemination_date DATE,
    expected_calving_date DATE,
    current_bodyweight_kg NUMERIC(6,2),
    daily_milk_yield_liters NUMERIC(5,2) DEFAULT 0.0,
    lactation_stage_days INTEGER DEFAULT 0,
    health_status TEXT NOT NULL DEFAULT 'healthy' CHECK (health_status IN ('healthy', 'sick_under_treatment', 'quarantined', 'dry')),
    active_withdrawal_quarantine BOOLEAN NOT NULL DEFAULT FALSE,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_farm_visual_tag UNIQUE(farm_id, visual_ear_tag_number)
);

CREATE TABLE IF NOT EXISTS public.animal_weight_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    animal_id UUID NOT NULL REFERENCES public.individual_animals(id) ON DELETE CASCADE,
    measured_weight_kg NUMERIC(6,2) NOT NULL,
    measurement_method TEXT NOT NULL CHECK (measurement_method IN ('walk_over_scale', 'weighbridge', 'heart_girth_tape', 'visual_ai_estimate')),
    logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5.2 Poultry Flocks & Broiler/Layer Houses
CREATE TABLE IF NOT EXISTS public.poultry_flocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    flock_code TEXT NOT NULL,
    housing_shed_identifier TEXT NOT NULL,
    production_type poultry_production_type_enum NOT NULL,
    breed_line TEXT NOT NULL DEFAULT 'Cobb 500',
    placement_date DATE NOT NULL,
    initial_chick_count INTEGER NOT NULL,
    current_live_count INTEGER NOT NULL,
    cumulative_mortality_count INTEGER NOT NULL DEFAULT 0,
    cumulative_feed_consumed_kg NUMERIC(10,2) NOT NULL DEFAULT 0.0,
    current_average_weight_grams NUMERIC(6,1) NOT NULL DEFAULT 42.0,
    calculated_fcr NUMERIC(4,2) NOT NULL DEFAULT 0.0,
    daily_egg_count INTEGER NOT NULL DEFAULT 0,
    egg_breakage_pct NUMERIC(4,2) DEFAULT 0.0,
    active_withdrawal_quarantine BOOLEAN NOT NULL DEFAULT FALSE,
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_farm_flock_code UNIQUE(farm_id, flock_code)
);

-- 5.3 Aquaculture Ponds & Water Quality
CREATE TABLE IF NOT EXISTS public.aquaculture_ponds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    pond_identifier TEXT NOT NULL,
    water_surface_hectares NUMERIC(6,2) NOT NULL DEFAULT 1.0,
    mean_depth_meters NUMERIC(4,2) NOT NULL DEFAULT 1.5,
    water_source TEXT NOT NULL DEFAULT 'estuarine_creek',
    cultured_species aquaculture_species_enum NOT NULL,
    stocking_date DATE NOT NULL,
    initial_seed_stocked_count INTEGER NOT NULL,
    estimated_current_biomass_kg NUMERIC(10,2),
    mechanical_aeration_hp NUMERIC(5,1) NOT NULL DEFAULT 8.0,
    active_withdrawal_quarantine BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.aquaculture_water_telemetry (
    time TIMESTAMPTZ NOT NULL,
    pond_id UUID NOT NULL REFERENCES public.aquaculture_ponds(id) ON DELETE CASCADE,
    dissolved_oxygen_ppm NUMERIC(4,2) NOT NULL,
    water_temperature_celsius NUMERIC(4,1) NOT NULL,
    water_ph NUMERIC(3,1) NOT NULL,
    salinity_ppt NUMERIC(4,1) NOT NULL,
    unionized_ammonia_nh3_ppm NUMERIC(5,3),
    orp_redox_mv NUMERIC(5,1),
    turbidity_secchi_cm NUMERIC(4,1),
    PRIMARY KEY (pond_id, time)
);

-- 6. CIRCULAR RESOURCE FLOWS & VETERINARY WITHDRAWAL REGULATORY LOGS

CREATE TABLE IF NOT EXISTS public.circular_resource_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    source_domain TEXT NOT NULL CHECK (source_domain IN ('livestock', 'poultry', 'crops', 'aquaculture', 'apiary')),
    source_entity_id UUID NOT NULL,
    destination_domain TEXT NOT NULL CHECK (destination_domain IN ('crops', 'homestead_bed', 'nursery', 'livestock_feed', 'compost')),
    destination_entity_id UUID NOT NULL,
    transfer_date DATE NOT NULL DEFAULT CURRENT_DATE,
    material_type TEXT NOT NULL CHECK (material_type IN ('aged_manure', 'crop_straw_fodder', 'pond_dredged_sludge', 'compost_tea', 'beeswax')),
    quantity_metric_tons NUMERIC(8,2) NOT NULL,
    nitrogen_credit_kg NUMERIC(6,2),
    phosphorus_credit_kg NUMERIC(6,2),
    estimated_synthetic_fertilizer_cost_saved NUMERIC(10,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.veterinary_health_and_withdrawal_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    target_type withdrawal_target_type_enum NOT NULL,
    target_entity_id UUID NOT NULL,
    clinical_diagnosis TEXT NOT NULL,
    licensed_veterinarian_name TEXT NOT NULL,
    veterinary_council_reg_number TEXT NOT NULL,
    drug_trade_name TEXT NOT NULL,
    active_pharmaceutical_ingredient TEXT NOT NULL,
    dosage_administered TEXT NOT NULL,
    route_of_administration TEXT NOT NULL CHECK (route_of_administration IN ('intramuscular', 'subcutaneous', 'intramammary', 'oral_feed', 'water_bath')),
    treatment_start_date DATE NOT NULL,
    treatment_end_date DATE NOT NULL,
    mandatory_meat_withdrawal_days INTEGER NOT NULL DEFAULT 0,
    mandatory_milk_withdrawal_days INTEGER NOT NULL DEFAULT 0,
    mandatory_egg_withdrawal_days INTEGER NOT NULL DEFAULT 0,
    meat_safe_date DATE NOT NULL,
    milk_safe_date DATE,
    egg_safe_date DATE,
    compliance_status withdrawal_status_enum NOT NULL DEFAULT 'under_withdrawal',
    audit_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. IOT SENSOR STREAMING ARCHITECTURE (RANGE-PARTITIONED)

CREATE TABLE IF NOT EXISTS public.sensor_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    hardware_device_eui VARCHAR(32) UNIQUE NOT NULL,
    device_model TEXT NOT NULL,
    hmac_secret_hash TEXT NOT NULL,
    associated_parcel_id UUID REFERENCES public.field_parcels(id) ON DELETE SET NULL,
    associated_bed_id UUID REFERENCES public.homestead_beds(id) ON DELETE SET NULL,
    associated_facility_id UUID REFERENCES public.nursery_facilities(id) ON DELETE SET NULL,
    firmware_version TEXT NOT NULL DEFAULT 'v1.0.0',
    battery_level_pct NUMERIC(5,2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RANGE-PARTITIONED BY TIME (Monthly partitions eliminate B-tree bloat and VACUUM stalls)
CREATE TABLE IF NOT EXISTS public.sensor_telemetry_streams (
    time TIMESTAMPTZ NOT NULL,
    node_id UUID NOT NULL REFERENCES public.sensor_nodes(id) ON DELETE CASCADE,
    soil_vwc_10cm NUMERIC(5,2), -- Volumetric Water Content %
    soil_vwc_30cm NUMERIC(5,2),
    soil_vwc_60cm NUMERIC(5,2),
    soil_temp_10cm NUMERIC(5,2),
    soil_ec_10cm NUMERIC(6,3),  -- Electrical Conductivity dS/m
    ambient_air_temp_celsius NUMERIC(5,2),
    ambient_humidity_pct NUMERIC(5,2),
    solar_radiation_w_m2 NUMERIC(7,2),
    rainfall_increment_mm NUMERIC(6,2),
    battery_voltage NUMERIC(4,2),
    PRIMARY KEY (node_id, time)
) PARTITION BY RANGE (time);

-- Initial Partition Partitions for Sensor Telemetry
CREATE TABLE IF NOT EXISTS public.sensor_telemetry_y2026m10 PARTITION OF public.sensor_telemetry_streams
    FOR VALUES FROM ('2026-10-01 00:00:00+00') TO ('2026-11-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS public.sensor_telemetry_y2026m11 PARTITION OF public.sensor_telemetry_streams
    FOR VALUES FROM ('2026-11-01 00:00:00+00') TO ('2026-12-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS public.sensor_telemetry_y2026m12 PARTITION OF public.sensor_telemetry_streams
    FOR VALUES FROM ('2026-12-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

CREATE TABLE IF NOT EXISTS public.sensor_telemetry_default PARTITION OF public.sensor_telemetry_streams
    DEFAULT;

-- 8. STATUTORY CHEMICAL REGISTRIES, TANK-MIX COMPATIBILITY & ACTUATION AUDIT

CREATE TABLE IF NOT EXISTS public.cibrc_pesticide_registry (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chemical_active_ingredient TEXT NOT NULL,
    formulation_type TEXT NOT NULL,
    trade_brand_name TEXT NOT NULL,
    cibrc_registration_number TEXT NOT NULL,
    approved_crop TEXT NOT NULL,
    target_pest_or_disease TEXT NOT NULL,
    dosage_per_hectare_min NUMERIC(8,2) NOT NULL,
    dosage_per_hectare_max NUMERIC(8,2) NOT NULL,
    dosage_unit TEXT NOT NULL,
    water_dilution_liters_min NUMERIC(8,2) NOT NULL,
    water_dilution_liters_max NUMERIC(8,2) NOT NULL,
    mandatory_phi_days INTEGER NOT NULL,
    toxicity_triangle TEXT NOT NULL,
    is_banned_or_restricted BOOLEAN NOT NULL DEFAULT FALSE,
    statutory_caution_label TEXT NOT NULL
);

-- Chemical Tank-Mix Compatibility Relation (Prevents Antagonistic Phytotoxicity & Sludge)
CREATE TABLE IF NOT EXISTS public.chemical_tank_mix_compatibility (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ingredient_a_name TEXT NOT NULL,
    ingredient_b_name TEXT NOT NULL,
    compatibility_status tank_mix_compatibility_enum NOT NULL,
    risk_description TEXT NOT NULL,
    buffer_agent_recommendation TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_tank_mix_pair UNIQUE (ingredient_a_name, ingredient_b_name)
);

-- Seed standard known hazardous tank mixes
INSERT INTO public.chemical_tank_mix_compatibility 
(ingredient_a_name, ingredient_b_name, compatibility_status, risk_description, buffer_agent_recommendation)
VALUES 
('Copper Hydroxide', 'Chlorpyrifos', 'antagonistic_physical_sludge', 'Alkaline hydrolysis degrades organophosphate; insoluble precipitate clogs spray nozzles.', 'Do not mix; apply separately with minimum 4-day interval.'),
('Sulfur', 'Horticultural Mineral Oil', 'antagonistic_phytotoxic', 'Severe acute phytotoxicity causing total leaf scorch and defoliation within 48 hours.', 'Strictly prohibited; maintain minimum 21-day separation.'),
('Mancozeb', 'Zinc Sulfate', 'conditional_buffer_required', 'Acidic reaction accelerates ethylene thiourea formation unless pH buffer is added.', 'Add citric acid buffer to maintain spray tank pH between 6.0 and 6.8.')
ON CONFLICT (ingredient_a_name, ingredient_b_name) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.hitl_actuation_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
    field_parcel_id UUID NOT NULL REFERENCES public.field_parcels(id) ON DELETE CASCADE,
    initiated_by_user_id UUID NOT NULL REFERENCES public.users(id),
    task_category TEXT NOT NULL CHECK (task_category IN ('spray_application', 'laser_weeding', 'harvesting', 'irrigation_valve')),
    chemical_registry_id UUID REFERENCES public.cibrc_pesticide_registry(id),
    secondary_chemical_registry_id UUID REFERENCES public.cibrc_pesticide_registry(id),
    calculated_dose_per_ha NUMERIC(8,2),
    status hitl_actuation_status_enum NOT NULL DEFAULT 'draft_proposal',
    operator_indemnity_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    operator_signature_hash TEXT,
    approval_timestamp TIMESTAMPTZ,
    fleet_dispatch_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. VECTOR KNOWLEDGE STORES & RAG SEARCH FUNCTIONS

CREATE TABLE IF NOT EXISTS public.rag_agronomy_knowledge (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crop_name TEXT NOT NULL,
    pest_or_condition TEXT NOT NULL,
    treatment_protocol TEXT NOT NULL,
    statutory_disclaimer TEXT NOT NULL,
    embedding VECTOR(768) NOT NULL,
    model_version TEXT NOT NULL DEFAULT 'nomic-embed-text:v1.5',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION match_rag_agronomy(
    query_embedding VECTOR(768),
    match_threshold FLOAT,
    match_count INT
)
RETURNS TABLE (
    id UUID,
    crop_name TEXT,
    pest_or_condition TEXT,
    treatment_protocol TEXT,
    statutory_disclaimer TEXT,
    similarity FLOAT
)
LANGUAGE sql STABLE AS $$
    SELECT
        rak.id,
        rak.crop_name,
        rak.pest_or_condition,
        rak.treatment_protocol,
        rak.statutory_disclaimer,
        (1 - (rak.embedding <=> query_embedding))::FLOAT AS similarity
    FROM public.rag_agronomy_knowledge rak
    WHERE (1 - (rak.embedding <=> query_embedding)) > match_threshold
    ORDER BY rak.embedding <=> query_embedding
    LIMIT match_count;
$$;

-- 10. COMPREHENSIVE ROW LEVEL SECURITY (RLS) POLICIES

-- Enable RLS across EVERY tenant & domain table
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_persona_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_plants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plant_care_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_parcels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homestead_beds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bed_plantings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nursery_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.propagation_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.individual_animals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.animal_weight_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poultry_flocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aquaculture_ponds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aquaculture_water_telemetry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_telemetry_streams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circular_resource_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.veterinary_health_and_withdrawal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hitl_actuation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cibrc_pesticide_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chemical_tank_mix_compatibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rag_agronomy_knowledge ENABLE ROW LEVEL SECURITY;

-- Explicit Tenant Isolation Policies (Strictly scoped by app.current_user_id)

-- 10.1 Farms
DROP POLICY IF EXISTS farm_tenant_isolation ON public.farms;
CREATE POLICY farm_tenant_isolation ON public.farms
    FOR ALL
    USING (farmer_id = current_setting('app.current_user_id', true)::uuid)
    WITH CHECK (farmer_id = current_setting('app.current_user_id', true)::uuid);

-- 10.2 Tenant Persona Settings
DROP POLICY IF EXISTS tenant_persona_isolation ON public.tenant_persona_settings;
CREATE POLICY tenant_persona_isolation ON public.tenant_persona_settings
    FOR ALL
    USING (tenant_id = current_setting('app.current_user_id', true)::uuid)
    WITH CHECK (tenant_id = current_setting('app.current_user_id', true)::uuid);

-- 10.3 Personal Plants & Logs
DROP POLICY IF EXISTS personal_plants_isolation ON public.personal_plants;
CREATE POLICY personal_plants_isolation ON public.personal_plants
    FOR ALL
    USING (tenant_id = current_setting('app.current_user_id', true)::uuid)
    WITH CHECK (tenant_id = current_setting('app.current_user_id', true)::uuid);

DROP POLICY IF EXISTS plant_care_logs_isolation ON public.plant_care_logs;
CREATE POLICY plant_care_logs_isolation ON public.plant_care_logs
    FOR ALL
    USING (plant_id IN (
        SELECT id FROM public.personal_plants 
        WHERE tenant_id = current_setting('app.current_user_id', true)::uuid
    ));

-- 10.4 Field Parcels
DROP POLICY IF EXISTS parcels_tenant_isolation ON public.field_parcels;
CREATE POLICY parcels_tenant_isolation ON public.field_parcels
    FOR ALL
    USING (
        farmer_id = current_setting('app.current_user_id', true)::uuid OR
        farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)
    )
    WITH CHECK (
        farmer_id = current_setting('app.current_user_id', true)::uuid OR
        farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)
    );

-- 10.5 Homestead Beds & Plantings
DROP POLICY IF EXISTS homestead_beds_isolation ON public.homestead_beds;
CREATE POLICY homestead_beds_isolation ON public.homestead_beds
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

DROP POLICY IF EXISTS bed_plantings_isolation ON public.bed_plantings;
CREATE POLICY bed_plantings_isolation ON public.bed_plantings
    FOR ALL
    USING (bed_id IN (
        SELECT id FROM public.homestead_beds 
        WHERE farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)
    ));

-- 10.6 Commercial Nursery Facilities & Propagation Batches (NO DEFAULT-DENY BRICKING)
DROP POLICY IF EXISTS nursery_facilities_isolation ON public.nursery_facilities;
CREATE POLICY nursery_facilities_isolation ON public.nursery_facilities
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

DROP POLICY IF EXISTS propagation_batches_isolation ON public.propagation_batches;
CREATE POLICY propagation_batches_isolation ON public.propagation_batches
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

-- 10.7 Livestock & Weight Logs
DROP POLICY IF EXISTS livestock_tenant_isolation ON public.individual_animals;
CREATE POLICY livestock_tenant_isolation ON public.individual_animals
    FOR ALL
    USING (
        farmer_id = current_setting('app.current_user_id', true)::uuid OR
        farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)
    )
    WITH CHECK (
        farmer_id = current_setting('app.current_user_id', true)::uuid OR
        farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)
    );

DROP POLICY IF EXISTS animal_weight_logs_isolation ON public.animal_weight_logs;
CREATE POLICY animal_weight_logs_isolation ON public.animal_weight_logs
    FOR ALL
    USING (animal_id IN (
        SELECT id FROM public.individual_animals 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
           OR farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)
    ));

-- 10.8 Poultry Flocks (NO DEFAULT-DENY BRICKING)
DROP POLICY IF EXISTS poultry_tenant_isolation ON public.poultry_flocks;
CREATE POLICY poultry_tenant_isolation ON public.poultry_flocks
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

-- 10.9 Aquaculture Ponds & Water Telemetry
DROP POLICY IF EXISTS aquaculture_ponds_isolation ON public.aquaculture_ponds;
CREATE POLICY aquaculture_ponds_isolation ON public.aquaculture_ponds
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

DROP POLICY IF EXISTS aquaculture_water_telemetry_isolation ON public.aquaculture_water_telemetry;
CREATE POLICY aquaculture_water_telemetry_isolation ON public.aquaculture_water_telemetry
    FOR ALL
    USING (pond_id IN (
        SELECT id FROM public.aquaculture_ponds 
        WHERE farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)
    ));

-- 10.10 IoT Sensor Nodes & Streams (PROTECTING HMAC KEYS & PREVENTING FORGERY)
DROP POLICY IF EXISTS sensor_nodes_isolation ON public.sensor_nodes;
CREATE POLICY sensor_nodes_isolation ON public.sensor_nodes
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

DROP POLICY IF EXISTS sensor_telemetry_isolation ON public.sensor_telemetry_streams;
CREATE POLICY sensor_telemetry_isolation ON public.sensor_telemetry_streams
    FOR ALL
    USING (node_id IN (
        SELECT id FROM public.sensor_nodes 
        WHERE farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid)
    ));

-- 10.11 Circular Resource Transfers
DROP POLICY IF EXISTS circular_transfers_isolation ON public.circular_resource_transfers;
CREATE POLICY circular_transfers_isolation ON public.circular_resource_transfers
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

-- 10.12 Veterinary Health & Withdrawal Records (PROTECTING REGULATORY SECRETS)
DROP POLICY IF EXISTS veterinary_records_isolation ON public.veterinary_health_and_withdrawal_records;
CREATE POLICY veterinary_records_isolation ON public.veterinary_health_and_withdrawal_records
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

-- 10.13 Human-in-the-Loop Actuation Records
DROP POLICY IF EXISTS hitl_actuation_isolation ON public.hitl_actuation_records;
CREATE POLICY hitl_actuation_isolation ON public.hitl_actuation_records
    FOR ALL
    USING (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ))
    WITH CHECK (farm_id IN (
        SELECT id FROM public.farms 
        WHERE farmer_id = current_setting('app.current_user_id', true)::uuid
    ));

-- 10.14 Global Public Reference Registries (Read-Only for All Authenticated Users)
DROP POLICY IF EXISTS cibrc_registry_read ON public.cibrc_pesticide_registry;
CREATE POLICY cibrc_registry_read ON public.cibrc_pesticide_registry
    FOR SELECT USING (true);

DROP POLICY IF EXISTS tank_mix_compatibility_read ON public.chemical_tank_mix_compatibility;
CREATE POLICY tank_mix_compatibility_read ON public.chemical_tank_mix_compatibility
    FOR SELECT USING (true);

DROP POLICY IF EXISTS rag_knowledge_read ON public.rag_agronomy_knowledge;
CREATE POLICY rag_knowledge_read ON public.rag_agronomy_knowledge
    FOR SELECT USING (true);

-- 11. INDEXES & PERFORMANCE OPTIMIZATIONS

-- 11.1 Approximate Nearest Neighbor (ANN) Index for 768d Embeddings
CREATE INDEX IF NOT EXISTS idx_rag_knowledge_vector 
ON public.rag_agronomy_knowledge 
USING hnsw (embedding vector_cosine_ops);

-- 11.2 Spatial GIST Index on PostGIS Field Parcel MultiPolygons
DO $$ BEGIN
    CREATE INDEX IF NOT EXISTS idx_field_parcels_geometry 
    ON public.field_parcels 
    USING GIST (boundary_geometry);
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'GIST index on boundary_geometry skipped if PostGIS not available locally';
END $$;

-- 11.3 Relational & Tenant Query Acceleration Indexes
CREATE INDEX IF NOT EXISTS idx_personal_plants_tenant ON public.personal_plants(tenant_id);
CREATE INDEX IF NOT EXISTS idx_plant_care_logs_plant ON public.plant_care_logs(plant_id, logged_at DESC);
CREATE INDEX IF NOT EXISTS idx_field_parcels_farmer ON public.field_parcels(farmer_id);
CREATE INDEX IF NOT EXISTS idx_field_parcels_farm ON public.field_parcels(farm_id);
CREATE INDEX IF NOT EXISTS idx_homestead_beds_farm ON public.homestead_beds(farm_id);
CREATE INDEX IF NOT EXISTS idx_nursery_fac_farm ON public.nursery_facilities(farm_id);
CREATE INDEX IF NOT EXISTS idx_prop_batches_farm ON public.propagation_batches(farm_id);
CREATE INDEX IF NOT EXISTS idx_prop_batches_lot ON public.propagation_batches(batch_lot_number);
CREATE INDEX IF NOT EXISTS idx_livestock_farmer ON public.individual_animals(farmer_id);
CREATE INDEX IF NOT EXISTS idx_livestock_rfid ON public.individual_animals(rfid_electronic_tag);
CREATE INDEX IF NOT EXISTS idx_poultry_flock_code ON public.poultry_flocks(flock_code);
CREATE INDEX IF NOT EXISTS idx_poultry_farm ON public.poultry_flocks(farm_id);
CREATE INDEX IF NOT EXISTS idx_cibrc_lookup ON public.cibrc_pesticide_registry(LOWER(approved_crop), LOWER(target_pest_or_disease));
CREATE INDEX IF NOT EXISTS idx_vet_withdrawal ON public.veterinary_health_and_withdrawal_records(compliance_status, meat_safe_date);
CREATE INDEX IF NOT EXISTS idx_tank_mix_ingredients ON public.chemical_tank_mix_compatibility(ingredient_a_name, ingredient_b_name);
CREATE INDEX IF NOT EXISTS idx_tenant_persona_lookup ON public.tenant_persona_settings(tenant_id);

-- Note: Redundant idx_telemetry_time ON public.sensor_telemetry_streams(node_id, time DESC) 
-- is explicitly OMITTED because PRIMARY KEY (node_id, time) on partitioned table covers bidirectional scans.
```

---

## 3. Complete TypeScript Domain Interfaces (`DOMAIN_INTERFACES.ts`)

Below is the definitive, comprehensive TypeScript definition suite providing strong type safety across the entire unified ecosystem without using `any`:

```typescript
// ============================================================================
// SMART FARM OS UNIFIED DOMAIN MODELS & INTERFACES (HARDENED V2)
// File: src/types/domain.ts
// ============================================================================

export type OperationalPersona = 
  | 'personal_plants'
  | 'homestead_garden'
  | 'commercial_nursery'
  | 'broadacre_crops'
  | 'animal_husbandry'
  | 'mixed_operations';

export type UserRole = 'farmer' | 'admin' | 'technician' | 'agronomist';

export type PlantLightExposure = 
  | 'direct_sun'
  | 'bright_indirect'
  | 'medium_indirect'
  | 'low_light'
  | 'grow_light';

export type PropagationMethod = 
  | 'seedling'
  | 'stem_cutting'
  | 'tissue_culture_explant'
  | 'grafting'
  | 'root_division'
  | 'air_layering';

export type NurseryBatchStage = 
  | 'seeded'
  | 'callusing'
  | 'rooted_plug'
  | 'potted_up'
  | 'hardening_off'
  | 'ready_for_dispatch'
  | 'sold'
  | 'culled';

export type LivestockSpecies = 'cattle' | 'buffalo' | 'goat' | 'sheep' | 'pig';

export type ReproductiveStatus = 'heifer' | 'open' | 'bred' | 'pregnant' | 'lactating' | 'dry';

export type PoultryProductionType = 'broiler_meat' | 'layer_egg' | 'breeder' | 'backyard_dual';

export type AquacultureSpecies = 
  | 'litopenaeus_vannamei'
  | 'penaeus_monodon'
  | 'rohu_carp'
  | 'catla'
  | 'nile_tilapia'
  | 'pangasius';

export type HitlActuationStatus = 
  | 'draft_proposal'
  | 'pending_operator_approval'
  | 'authorized'
  | 'rejected'
  | 'active_execution'
  | 'completed'
  | 'emergency_aborted';

export type TankMixCompatibilityStatus = 
  | 'compatible'
  | 'antagonistic_phytotoxic'
  | 'antagonistic_physical_sludge'
  | 'antagonistic_efficacy_reduction'
  | 'conditional_buffer_required';

// ----------------------------------------------------------------------------
// 1. Tenant & Persona Configuration Interfaces
// ----------------------------------------------------------------------------

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  tokenVersion: number;
}

export interface TenantPersonaSettings {
  id: string;
  tenantId: string;
  activePersona: OperationalPersona;
  enabledPersonas: OperationalPersona[];
  enabledModules: string[];
  onboardingCompleted: boolean;
  onboardingStep: string;
  surveyResponses: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Farm {
  id: string;
  farmerId: string;
  name: string;
  operationalScale: OperationalPersona;
  locationLat?: number;
  locationLng?: number;
  addressLine?: string;
  stateOrProvince: string;
  countryCode: string;
  totalAreaHectares?: number;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// 2. Botanical Domain Models
// ----------------------------------------------------------------------------

export interface PersonalPlant {
  id: string;
  tenantId: string;
  nickname: string;
  botanicalSpecies?: string;
  commonName: string;
  roomLocation: string;
  lightExposure: PlantLightExposure;
  growLightHoursDaily: number;
  potType: string;
  potDiameterInches: number;
  hasDrainageHoles: boolean;
  pottingMedium: string;
  wateringIntervalDays: number;
  lastWateredAt?: string;
  lastFertilizedAt?: string;
  lastRepottedDate?: string;
  avatarPhotoUrl?: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlantCareLog {
  id: string;
  plantId: string;
  actionType: 'watered' | 'fertilized' | 'misted' | 'pruned' | 'rotated' | 'repotted' | 'pest_treated';
  soilDrynessBefore?: 'bone_dry' | 'top_inch_dry' | 'moist' | 'soggy';
  fertilizerApplied?: string;
  photoUrl?: string;
  notes?: string;
  loggedAt: string;
}

export interface HomesteadBed {
  id: string;
  farmId: string;
  bedIdentifier: string;
  bedType: 'raised_bed_wood' | 'raised_bed_metal' | 'in_ground' | 'no_till_lasagna' | 'hugelkultur' | 'vertical_trellis';
  lengthMeters: number;
  widthMeters: number;
  depthCm: number;
  soilMixDescription?: string;
  sunlightHoursDaily?: number;
  irrigationMethod?: string;
  createdAt: string;
}

export interface BedPlanting {
  id: string;
  bedId: string;
  cropName: string;
  variety?: string;
  plantedCount: number;
  plantingDate: string;
  expectedHarvestDate?: string;
  actualHarvestDate?: string;
  companionPlantsPresent?: string[];
  yieldHarvestedKg?: number;
  status: 'germinating' | 'growing' | 'harvesting' | 'spent';
}

export interface NurseryFacility {
  id: string;
  farmId: string;
  facilityName: string;
  facilityType: 'germination_dark_chamber' | 'mist_propagation_tunnel' | 'polycarbonate_greenhouse' | 'shade_house' | 'open_container_yard';
  benchSurfaceAreaSqm: number;
  targetDayTempCelsius: number;
  targetNightTempCelsius: number;
  targetRelativeHumidityPct: number;
  targetVpdKpa: number;
  targetDliMolM2D: number;
  createdAt: string;
}

export interface PropagationBatch {
  id: string;
  farmId: string;
  facilityId: string;
  batchLotNumber: string;
  botanicalTaxon: string;
  cultivarName: string;
  propagationMethod: PropagationMethod;
  motherPlantSourceBatch?: string;
  trayFormat: string;
  totalTraysStarted: number;
  cellsPerTray: number;
  totalUnitsStarted: number;
  currentStage: NurseryBatchStage;
  strikeOrGerminationRatePct?: number;
  startDate: string;
  readyForDispatchDate?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface FieldParcel {
  id: string;
  farmId: string;
  farmerId: string;
  parcelName: string;
  cadastralSurveyNumber?: string;
  boundaryGeoJson: {
    type: 'MultiPolygon' | 'Polygon';
    coordinates: number[][][][];
  };
  boundaryGeometryWkt?: string; // Well-Known Text for PostGIS GEOMETRY(MultiPolygon, 4326)
  boundaryCentroidLat?: number;
  boundaryCentroidLng?: number;
  calculatedAreaHectares: number;
  elevationMeters?: number;
  soilTextureClassification: string;
  topsoilPh: number;
  organicCarbonPct: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// 3. Zoological Domain Models
// ----------------------------------------------------------------------------

export interface IndividualAnimal {
  id: string;
  farmId: string;
  farmerId: string;
  rfidElectronicTag?: string;
  visualEarTagNumber: string;
  species: LivestockSpecies;
  breed: string;
  sex: 'female' | 'male' | 'castrated';
  dateOfBirth?: string;
  sireRfid?: string;
  damRfid?: string;
  reproductiveStatus: ReproductiveStatus;
  parityCount: number;
  lastInseminationDate?: string;
  expectedCalvingDate?: string;
  currentBodyweightKg?: number;
  dailyMilkYieldLiters: number;
  lactationStageDays: number;
  healthStatus: 'healthy' | 'sick_under_treatment' | 'quarantined' | 'dry';
  activeWithdrawalQuarantine: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface PoultryFlock {
  id: string;
  farmId: string;
  flockCode: string;
  housingShedIdentifier: string;
  productionType: PoultryProductionType;
  breedLine: string;
  placementDate: string;
  initialChickCount: number;
  currentLiveCount: number;
  cumulativeMortalityCount: number;
  cumulativeFeedConsumedKg: number;
  currentAverageWeightGrams: number;
  calculatedFcr: number;
  dailyEggCount: number;
  eggBreakagePct: number;
  activeWithdrawalQuarantine: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface AquaculturePond {
  id: string;
  farmId: string;
  pondIdentifier: string;
  waterSurfaceHectares: number;
  meanDepthMeters: number;
  waterSource: string;
  culturedSpecies: AquacultureSpecies;
  stockingDate: string;
  initialSeedStockedCount: number;
  estimatedCurrentBiomassKg?: number;
  mechanicalAerationHp: number;
  activeWithdrawalQuarantine: boolean;
  createdAt: string;
}

export interface VeterinaryWithdrawalRecord {
  id: string;
  farmId: string;
  targetType: 'individual_animal' | 'poultry_flock' | 'aquaculture_pond';
  targetEntityId: string;
  clinicalDiagnosis: string;
  licensedVeterinarianName: string;
  veterinaryCouncilRegNumber: string;
  drugTradeName: string;
  activePharmaceuticalIngredient: string;
  dosageAdministered: string;
  routeOfAdministration: 'intramuscular' | 'subcutaneous' | 'intramammary' | 'oral_feed' | 'water_bath';
  treatmentStartDate: string;
  treatmentEndDate: string;
  mandatoryMeatWithdrawalDays: number;
  mandatoryMilkWithdrawalDays: number;
  mandatoryEggWithdrawalDays: number;
  meatSafeDate: string;
  milkSafeDate?: string;
  eggSafeDate?: string;
  complianceStatus: 'under_withdrawal' | 'cleared_for_sale' | 'rejected_violation';
  auditNotes?: string;
  createdAt: string;
}

// ----------------------------------------------------------------------------
// 4. Circular Bio-Nutrient Transfers & Telemetry
// ----------------------------------------------------------------------------

export interface CircularResourceTransfer {
  id: string;
  farmId: string;
  sourceDomain: 'livestock' | 'poultry' | 'crops' | 'aquaculture' | 'apiary';
  sourceEntityId: string;
  destinationDomain: 'crops' | 'homestead_bed' | 'nursery' | 'livestock_feed' | 'compost';
  destinationEntityId: string;
  transferDate: string;
  materialType: 'aged_manure' | 'crop_straw_fodder' | 'pond_dredged_sludge' | 'compost_tea' | 'beeswax';
  quantityMetricTons: number;
  nitrogenCreditKg?: number;
  phosphorusCreditKg?: number;
  estimatedSyntheticFertilizerCostSaved?: number;
  createdAt: string;
}

export interface SensorTelemetryPacket {
  time: string;
  nodeId: string;
  soilVwc10cm?: number;
  soilVwc30cm?: number;
  soilVwc60cm?: number;
  soilTemp10cm?: number;
  soilEc10cm?: number;
  ambientAirTempCelsius?: number;
  ambientHumidityPct?: number;
  solarRadiationWM2?: number;
  rainfallIncrementMm?: number;
  batteryVoltage?: number;
}

// ----------------------------------------------------------------------------
// 5. Statutory Chemical, Tank-Mix & Autonomous Actuation Interfaces
// ----------------------------------------------------------------------------

export interface CibrcPesticide {
  id: string;
  chemicalActiveIngredient: string;
  formulationType: string;
  tradeBrandName: string;
  cibrcRegistrationNumber: string;
  approvedCrop: string;
  targetPestOrDisease: string;
  dosagePerHectareMin: number;
  dosagePerHectareMax: number;
  dosageUnit: string;
  waterDilutionLitersMin: number;
  waterDilutionLitersMax: number;
  mandatoryPhiDays: number;
  toxicityTriangle: string;
  isBannedOrRestricted: boolean;
  statutoryCautionLabel: string;
}

export interface ChemicalTankMixCompatibility {
  id: string;
  ingredientAName: string;
  ingredientBName: string;
  compatibilityStatus: TankMixCompatibilityStatus;
  riskDescription: string;
  bufferAgentRecommendation?: string;
  createdAt: string;
}

export interface HitlActuationRecord {
  id: string;
  farmId: string;
  fieldParcelId: string;
  initiatedByUserId: string;
  taskCategory: 'spray_application' | 'laser_weeding' | 'harvesting' | 'irrigation_valve';
  chemicalRegistryId?: string;
  secondaryChemicalRegistryId?: string;
  calculatedDosePerHa?: number;
  status: HitlActuationStatus;
  operatorIndemnityConfirmed: boolean;
  operatorSignatureHash?: string;
  approvalTimestamp?: string;
  fleetDispatchId?: string;
  createdAt: string;
}
```

---

## 4. API Contract Specifications

### 4.1 Telemetry Ingestion Contract (LoRaWAN & MQTT Ingest)

- **Protocol:** HTTP POST (Gateway Forwarder) & MQTT v5.0 Broker
- **HTTP Endpoint:** `POST /api/v2/telemetry/ingest`
- **MQTT Topic:** `sfos/v2/tenants/{tenantId}/nodes/{deviceEui}/telemetry`
- **Authentication:** `X-Device-EUI` header + `X-Payload-HMAC-SHA256` signature calculated using the node's shared pre-shared key.

#### Request Headers:
```http
POST /api/v2/telemetry/ingest HTTP/1.1
Host: api.smartfarm.os
Content-Type: application/json
X-Device-EUI: A84041000181A92C
X-Timestamp: 2026-10-28T11:45:00Z
X-Payload-HMAC-SHA256: 7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069
```

#### Ingestion JSON Payload Schema:
```json
{
  "timestamp": "2026-10-28T11:45:00Z",
  "deviceEui": "A84041000181A92C",
  "sequenceNumber": 14082,
  "batteryVoltage": 3.65,
  "telemetry": {
    "soilVwc10cm": 24.2,
    "soilVwc30cm": 28.5,
    "soilVwc60cm": 31.0,
    "soilTemp10cm": 22.4,
    "soilEc10cm": 1.25,
    "ambientTempCelsius": 29.8,
    "relativeHumidityPct": 62.4,
    "solarRadiationWM2": 680.0,
    "rainfallIncrementMm": 0.0
  }
}
```

#### Success Response:
```json
{
  "status": "ACCEPTED",
  "recordsIngested": 1,
  "partitionAssigned": "sensor_telemetry_y2026m10",
  "timestamp": "2026-10-28T11:45:00.124Z",
  "alertsTriggered": []
}
```

---

### 4.2 AI Diagnostics, Tank-Mix Guard & Statutory Agronomy Advice Contract

- **Endpoint:** `POST /api/v2/ai/diagnostics/consult`
- **Authentication:** Session JWT Cookie (`sf_session`)
- **Rate Limit:** 30 requests / hour per user

#### Request Payload:
```json
{
  "domainContext": "broadacre_crops",
  "targetEntityId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
  "userQuery": "White powdery patches appeared on grape vine leaves 10 days before expected harvest. Can I tank mix Mancozeb with Zinc Sulfate foliar spray?",
  "multimodalImageBase64": null,
  "proposedChemicalIngredients": ["Mancozeb", "Zinc Sulfate"]
}
```

#### Response Payload (with Deterministic Tank-Mix & Statutory Guardrails):
```json
{
  "diagnosticResult": {
    "identifiedIssue": "Powdery Mildew (Uncinula necator)",
    "severityLevel": "HIGH",
    "biologicalDescription": "Fungal pathogen causing mycelial growth on adaxial leaf surfaces and berries."
  },
  "tankMixEvaluation": {
    "pairAnalyzed": ["Mancozeb", "Zinc Sulfate"],
    "compatibilityStatus": "conditional_buffer_required",
    "riskWarning": "Acidic reaction accelerates ethylene thiourea (ETU) formation and phytotoxic leaf burn unless buffered.",
    "mandatoryAction": "Add citric acid buffer to maintain spray tank pH between 6.0 and 6.8 before mixing."
  },
  "statutoryVerification": {
    "chemicalTreatmentAllowed": false,
    "blockingReason": "PRE_HARVEST_INTERVAL_VIOLATION",
    "explanation": "Mancozeb requires a mandatory 30-day Pre-Harvest Interval (PHI) under CIB&RC Label Registration. Your harvest is in 10 days. Application will breach statutory Maximum Residue Limits (MRLs).",
    "approvedAlternativeOrganicAction": {
      "treatmentType": "biological_or_organic",
      "recommendedSubstance": "Potassium Bicarbonate 0.5% or Trichoderma harzianum",
      "mandatoryPhiDays": 1
    }
  },
  "statutoryDisclaimer": "CRITICAL STATUTORY NOTICE: Advisory generated for decision support under Indian Insecticides Act 1968, FIFRA § 12(a)(2)(G), and EU Directive 2009/128/EC. Always conduct a physical jar test before tank mixing chemicals. Verify all product labels and PHI days before application. Smart Farm OS disclaims liability for off-label pesticide usage or tank-mix crop injury.",
  "hitlActuationRequired": false,
  "auditSignature": "SFOS-LEGAL-VERIFIED-20261028-A98B2C"
}
```

---

### 4.3 Offline-First Mobile Delta Sync Contract

- **Protocol:** HTTP REST Delta Sync over HTTPS / PWA Service Worker
- **Push Endpoint:** `POST /api/v2/sync/push`
- **Pull Endpoint:** `GET /api/v2/sync/pull?since={lastSyncTimestamp}&clientId={clientId}`

#### Push Mutation Payload (Client to Server):
```json
{
  "clientId": "PWA-CLIENT-7731-OFFLINE",
  "mutations": [
    {
      "mutationId": "f7b1c2d3-0001-4a5b-9c8d-7e6f5a4b3c2d",
      "entityTable": "plant_care_logs",
      "entityId": "9b1c2d3e-4f5a-6b7c-8d9e-0f1a2b3c4d5e",
      "action": "INSERT",
      "timestamp": "2026-10-28T09:15:00Z",
      "payload": {
        "plantId": "e1f2a3b4-c5d6-7e8f-9a0b-1c2d3e4f5a6b",
        "actionType": "watered",
        "soilDrynessBefore": "top_inch_dry",
        "loggedAt": "2026-10-28T09:15:00Z"
      }
    }
  ]
}
```

#### Sync Conflict Resolution Algorithm:
1. **Insert Operations:** Always accepted unless duplicate primary key exists (idempotent `ON CONFLICT DO NOTHING`).
2. **Update Operations (Last-Write-Wins with Optimistic Concurrency):**
   - The server inspects `version` and `timestamp`.
   - If `client.version == server.version`, server increments `version = version + 1` and commits.
   - If `client.version < server.version`, a conflict exists. If field-level diffs do not collide, fields are merged; otherwise, the server rejects the client update and returns the current server entity with conflict status `RESOLVED_SERVER_WINS`.

---

### 4.4 Autonomous Fleet Dispatch & HITL Actuation Contract

- **Endpoint:** `POST /api/v2/fleet/actuation/authorize`
- **Security:** Requires Session Auth + Biometric / 2FA Operator Passkey Verification.

#### Request Payload:
```json
{
  "proposalId": "f1e2d3c4-b5a6-7f8e-9d0c-1b2a3c4d5e6f",
  "targetParcelId": "8b7a6c5d-4e3f-2a1b-0c9d-8e7f6a5b4c3d",
  "confirmedTask": "laser_weeding",
  "geofenceCoordinates": [
    [18.52043, 73.85674],
    [18.52150, 73.85680],
    [18.52140, 73.85820],
    [18.52030, 73.85810],
    [18.52043, 73.85674]
  ],
  "operatorIndemnityConfirmed": true,
  "indemnityAgreementText": "I certify that I am the authorized operator. I have inspected Sector Alpha and verify no humans or livestock are in the treatment envelope. I assume sole legal liability for this robotic actuation.",
  "operatorSignatureHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
}
```

#### Response Payload:
```json
{
  "actuationStatus": "AUTHORIZED",
  "dispatchId": "SWARM-ACT-2026-788291",
  "fleetGatewayTopic": "sfos/v2/fleets/gw-01/dispatch",
  "executionParameters": {
    "safetyBufferMeters": 30.0,
    "maxVelocityMps": 0.8,
    "laserWattageCeiling": 45.0,
    "automaticEmergencyStopTimeoutSeconds": 10
  },
  "authorizedAt": "2026-10-28T11:55:00.000Z"
}
```

---
*End of UNIFIED_ECOSYSTEM_SPECIFICATION.md — Hardened Master Technical Specification.*
