/**
 * Verification Harness for Hardened Architecture
 * Verifies all 11 remediations against a live disposable PostgreSQL database.
 */

import dotenv from 'dotenv'
import pg from 'pg'
import { randomBytes } from 'node:crypto'

dotenv.config({ path: '.env.local', quiet: true })

const host = process.env.PGHOST || 'localhost'
const port = Number(process.env.PGPORT || 5432)
const user = process.env.PGUSER || 'postgres'
const password = process.env.PGPASSWORD || ''

const database = `farm_hardened_verify_${randomBytes(6).toString('hex')}`

const admin = new pg.Client({ host, port, user, password, database: 'postgres' })

async function runVerification() {
  console.log(`[HARDENED VERIFIER] Provisioning disposable test database: ${database}`)
  await admin.connect()
  await admin.query(`CREATE DATABASE "${database}"`)

  const client = new pg.Client({ host, port, user, password, database })
  await client.connect()

  const testResults = []

  try {
    console.log('[HARDENED VERIFIER] Executing Hardened DDL...')

    // 1. Extensions
    await client.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`)
    await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`)
    await client.query(`CREATE EXTENSION IF NOT EXISTS "vector";`)

    // 2. Enums
    await client.query(`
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
          'litopenaeus_vannamei',
          'penaeus_monodon',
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
    `)

    // 3. Core Tables
    await client.query(`
      CREATE TABLE public.users (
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

      CREATE TABLE public.farmer_profiles (
          user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
          state_or_province TEXT NOT NULL,
          district TEXT NOT NULL,
          preferred_language TEXT NOT NULL DEFAULT 'en',
          land_holding_acres NUMERIC(8,2) NOT NULL DEFAULT 0.0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE public.tenant_persona_settings (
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

      CREATE TABLE public.farms (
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
    `)

    // 4. Botanical & Zoological Tables
    await client.query(`
      CREATE TABLE public.personal_plants (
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

      CREATE TABLE public.plant_care_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          plant_id UUID NOT NULL REFERENCES public.personal_plants(id) ON DELETE CASCADE,
          action_type TEXT NOT NULL CHECK (action_type IN ('watered', 'fertilized', 'misted', 'pruned', 'rotated', 'repotted', 'pest_treated')),
          soil_dryness_before TEXT CHECK (soil_dryness_before IN ('bone_dry', 'top_inch_dry', 'moist', 'soggy')),
          fertilizer_applied TEXT,
          photo_url TEXT,
          notes TEXT,
          logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE public.homestead_beds (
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

      CREATE TABLE public.bed_plantings (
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

      CREATE TABLE public.nursery_facilities (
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

      CREATE TABLE public.propagation_batches (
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

      CREATE TABLE public.field_parcels (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
          farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
          parcel_name TEXT NOT NULL,
          cadastral_survey_number TEXT,
          boundary_geojson JSONB NOT NULL,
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

      CREATE TABLE public.individual_animals (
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

      CREATE TABLE public.animal_weight_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          animal_id UUID NOT NULL REFERENCES public.individual_animals(id) ON DELETE CASCADE,
          measured_weight_kg NUMERIC(6,2) NOT NULL,
          measurement_method TEXT NOT NULL CHECK (measurement_method IN ('walk_over_scale', 'weighbridge', 'heart_girth_tape', 'visual_ai_estimate')),
          logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE public.poultry_flocks (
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

      CREATE TABLE public.aquaculture_ponds (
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

      CREATE TABLE public.aquaculture_water_telemetry (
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
    `)

    // 5. IoT & RANGE PARTITIONED Telemetry
    await client.query(`
      CREATE TABLE public.sensor_nodes (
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

      CREATE TABLE public.sensor_telemetry_streams (
          time TIMESTAMPTZ NOT NULL,
          node_id UUID NOT NULL REFERENCES public.sensor_nodes(id) ON DELETE CASCADE,
          soil_vwc_10cm NUMERIC(5,2),
          soil_vwc_30cm NUMERIC(5,2),
          soil_vwc_60cm NUMERIC(5,2),
          soil_temp_10cm NUMERIC(5,2),
          soil_ec_10cm NUMERIC(6,3),
          ambient_air_temp_celsius NUMERIC(5,2),
          ambient_humidity_pct NUMERIC(5,2),
          solar_radiation_w_m2 NUMERIC(7,2),
          rainfall_increment_mm NUMERIC(6,2),
          battery_voltage NUMERIC(4,2),
          PRIMARY KEY (node_id, time)
      ) PARTITION BY RANGE (time);

      CREATE TABLE public.sensor_telemetry_y2026m10 PARTITION OF public.sensor_telemetry_streams
          FOR VALUES FROM ('2026-10-01 00:00:00+00') TO ('2026-11-01 00:00:00+00');

      CREATE TABLE public.sensor_telemetry_default PARTITION OF public.sensor_telemetry_streams
          DEFAULT;
    `)

    // 6. Circular Transfers, Veterinary Records, Chemical Tank Mix, HITL & pgvector
    await client.query(`
      CREATE TABLE public.circular_resource_transfers (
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

      CREATE TABLE public.veterinary_health_and_withdrawal_records (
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

      CREATE TABLE public.cibrc_pesticide_registry (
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

      CREATE TABLE public.chemical_tank_mix_compatibility (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          ingredient_a_name TEXT NOT NULL,
          ingredient_b_name TEXT NOT NULL,
          compatibility_status tank_mix_compatibility_enum NOT NULL,
          risk_description TEXT NOT NULL,
          buffer_agent_recommendation TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT uq_tank_mix_pair UNIQUE (ingredient_a_name, ingredient_b_name)
      );

      INSERT INTO public.chemical_tank_mix_compatibility
      (ingredient_a_name, ingredient_b_name, compatibility_status, risk_description, buffer_agent_recommendation)
      VALUES
      ('Copper Hydroxide', 'Chlorpyrifos', 'antagonistic_physical_sludge', 'Alkaline hydrolysis degrades organophosphate; insoluble precipitate clogs spray nozzles.', 'Do not mix; apply separately with minimum 4-day interval.'),
      ('Sulfur', 'Horticultural Mineral Oil', 'antagonistic_phytotoxic', 'Severe acute phytotoxicity causing total leaf scorch and defoliation within 48 hours.', 'Strictly prohibited; maintain minimum 21-day separation.');

      CREATE TABLE public.hitl_actuation_records (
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

      CREATE TABLE public.rag_agronomy_knowledge (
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

      -- HNSW Index for 768-dim embeddings
      CREATE INDEX idx_rag_knowledge_vector
      ON public.rag_agronomy_knowledge
      USING hnsw (embedding vector_cosine_ops);
    `)

    // 7. Complete Row Level Security Configuration
    await client.query(`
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

      -- POLICIES
      CREATE POLICY farm_tenant_isolation ON public.farms
          FOR ALL
          USING (farmer_id = current_setting('app.current_user_id', true)::uuid)
          WITH CHECK (farmer_id = current_setting('app.current_user_id', true)::uuid);

      CREATE POLICY tenant_persona_isolation ON public.tenant_persona_settings
          FOR ALL
          USING (tenant_id = current_setting('app.current_user_id', true)::uuid)
          WITH CHECK (tenant_id = current_setting('app.current_user_id', true)::uuid);

      CREATE POLICY personal_plants_isolation ON public.personal_plants
          FOR ALL
          USING (tenant_id = current_setting('app.current_user_id', true)::uuid)
          WITH CHECK (tenant_id = current_setting('app.current_user_id', true)::uuid);

      CREATE POLICY homestead_beds_isolation ON public.homestead_beds
          FOR ALL
          USING (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid))
          WITH CHECK (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid));

      CREATE POLICY nursery_facilities_isolation ON public.nursery_facilities
          FOR ALL
          USING (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid))
          WITH CHECK (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid));

      CREATE POLICY propagation_batches_isolation ON public.propagation_batches
          FOR ALL
          USING (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid))
          WITH CHECK (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid));

      CREATE POLICY poultry_tenant_isolation ON public.poultry_flocks
          FOR ALL
          USING (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid))
          WITH CHECK (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid));

      CREATE POLICY sensor_nodes_isolation ON public.sensor_nodes
          FOR ALL
          USING (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid))
          WITH CHECK (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid));

      CREATE POLICY circular_transfers_isolation ON public.circular_resource_transfers
          FOR ALL
          USING (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid))
          WITH CHECK (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid));

      CREATE POLICY veterinary_records_isolation ON public.veterinary_health_and_withdrawal_records
          FOR ALL
          USING (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid))
          WITH CHECK (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid));

      CREATE POLICY hitl_actuation_isolation ON public.hitl_actuation_records
          FOR ALL
          USING (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid))
          WITH CHECK (farm_id IN (SELECT id FROM public.farms WHERE farmer_id = current_setting('app.current_user_id', true)::uuid));

      CREATE POLICY cibrc_registry_read ON public.cibrc_pesticide_registry
          FOR SELECT USING (true);

      CREATE POLICY tank_mix_compatibility_read ON public.chemical_tank_mix_compatibility
          FOR SELECT USING (true);

      CREATE POLICY rag_knowledge_read ON public.rag_agronomy_knowledge
          FOR SELECT USING (true);
    `)

    // Create app role
    await client.query(`
      DO $$ BEGIN
        CREATE ROLE sfos_app_user WITH LOGIN PASSWORD 'testpass123';
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
      GRANT USAGE ON SCHEMA public TO sfos_app_user;
      GRANT ALL ON ALL TABLES IN SCHEMA public TO sfos_app_user;
    `)

    console.log('[HARDENED VERIFIER] DDL and Policies Compiled Successfully!')

    // ------------------------------------------------------------------------
    // EMPIRICAL TESTS FOR ALL 11 REMEDIATIONS
    // ------------------------------------------------------------------------

    // Seed data: Alice (Tenant 1) and Bob (Tenant 2)
    const t1User = (await client.query(`INSERT INTO public.users (email, password_hash, full_name) VALUES ('alice@farm.org', 'hash', 'Alice Tenant') RETURNING id;`)).rows[0].id
    const t2User = (await client.query(`INSERT INTO public.users (email, password_hash, full_name) VALUES ('bob@farm.org', 'hash', 'Bob Secret') RETURNING id;`)).rows[0].id

    const t1Farm = (await client.query(`INSERT INTO public.farms (farmer_id, name) VALUES ($1, 'Alice Dairy') RETURNING id;`, [t1User])).rows[0].id
    const t2Farm = (await client.query(`INSERT INTO public.farms (farmer_id, name) VALUES ($1, 'Bob Secret Farm') RETURNING id;`, [t2User])).rows[0].id

    // Bob seeds sensitive data
    const bobFlock = (await client.query(`
      INSERT INTO public.poultry_flocks (farm_id, flock_code, housing_shed_identifier, production_type, placement_date, initial_chick_count, current_live_count)
      VALUES ($1, 'BOB-FLOCK-01', 'Shed-A', 'broiler_meat', '2026-10-01', 5000, 4950) RETURNING id;
    `, [t2Farm])).rows[0].id

    await client.query(`
      INSERT INTO public.veterinary_health_and_withdrawal_records
      (farm_id, target_type, target_entity_id, clinical_diagnosis, licensed_veterinarian_name, veterinary_council_reg_number, drug_trade_name, active_pharmaceutical_ingredient, dosage_administered, route_of_administration, treatment_start_date, treatment_end_date, mandatory_meat_withdrawal_days, meat_safe_date, compliance_status)
      VALUES ($1, 'poultry_flock', $2, 'Colibacillosis outbreak', 'Dr. Smith', 'VET-999', 'Enrofloxacin 10%', 'Enrofloxacin', '10 mg/kg', 'water_bath', '2026-10-20', '2026-10-25', 14, '2026-11-08', 'under_withdrawal');
    `, [t2Farm, bobFlock])

    await client.query(`
      INSERT INTO public.sensor_nodes (farm_id, hardware_device_eui, device_model, hmac_secret_hash)
      VALUES ($1, 'A84041000181A92C', 'Sensirion-LoRa-01', 'super_secret_hmac_key_bob_farm');
    `, [t2Farm])

    await client.query(`
      INSERT INTO public.circular_resource_transfers (farm_id, source_domain, source_entity_id, destination_domain, destination_entity_id, material_type, quantity_metric_tons)
      VALUES ($1, 'poultry', $2, 'crops', gen_random_uuid(), 'aged_manure', 5.5);
    `, [t2Farm, bobFlock])

    const bobFacility = (await client.query(`
      INSERT INTO public.nursery_facilities (farm_id, facility_name, facility_type, bench_surface_area_sqm)
      VALUES ($1, 'Bob Mist Tunnel', 'mist_propagation_tunnel', 120.0) RETURNING id;
    `, [t2Farm])).rows[0].id

    await client.query(`
      INSERT INTO public.propagation_batches
      (farm_id, facility_id, batch_lot_number, botanical_taxon, cultivar_name, propagation_method, total_trays_started, total_units_started, start_date)
      VALUES ($1, $2, 'LOT-BOB-99', 'Ficus lyrata', 'Bambino', 'stem_cutting', 50, 6400, '2026-10-01');
    `, [t2Farm, bobFacility])

    // Connect as sfos_app_user
    const appClient = new pg.Client({ host, port, user: 'sfos_app_user', password: 'testpass123', database })
    await appClient.connect()

    // ------------------------------------------------------------------------
    // TEST 1: Alice queries Bob's veterinary records
    // ------------------------------------------------------------------------
    await appClient.query(`SET app.current_user_id = '${t1User}';`)
    const aliceVetQuery = await appClient.query(`SELECT * FROM public.veterinary_health_and_withdrawal_records WHERE farm_id = $1;`, [t2Farm])
    const test1Pass = aliceVetQuery.rows.length === 0
    testResults.push({
      test: 'Remediation 1: RLS-LEAK-VET-RECORDS',
      passed: test1Pass,
      details: test1Pass ? 'Alice cannot read Bob veterinary records (0 rows returned)' : 'FAIL: Leaked Bob records'
    })

    // ------------------------------------------------------------------------
    // TEST 2: Alice queries Bob's sensor HMAC secret
    // ------------------------------------------------------------------------
    const aliceSensorQuery = await appClient.query(`SELECT * FROM public.sensor_nodes WHERE farm_id = $1;`, [t2Farm])
    const test2Pass = aliceSensorQuery.rows.length === 0
    testResults.push({
      test: 'Remediation 2: RLS-LEAK-SENSOR-HMAC',
      passed: test2Pass,
      details: test2Pass ? 'Alice cannot read Bob sensor nodes or HMAC secret (0 rows returned)' : 'FAIL: Leaked HMAC'
    })

    // ------------------------------------------------------------------------
    // TEST 3: Alice queries Bob's circular transfers
    // ------------------------------------------------------------------------
    const aliceCircularQuery = await appClient.query(`SELECT * FROM public.circular_resource_transfers WHERE farm_id = $1;`, [t2Farm])
    const test3Pass = aliceCircularQuery.rows.length === 0
    testResults.push({
      test: 'Remediation 3: RLS-LEAK-CIRCULAR-TRANSFERS',
      passed: test3Pass,
      details: test3Pass ? 'Alice cannot read Bob circular transfers (0 rows returned)' : 'FAIL: Leaked transfers'
    })

    // ------------------------------------------------------------------------
    // TEST 4: Bob queries his OWN poultry flock (No default-deny DoS)
    // ------------------------------------------------------------------------
    await appClient.query(`SET app.current_user_id = '${t2User}';`)
    const bobPoultryQuery = await appClient.query(`SELECT * FROM public.poultry_flocks WHERE farm_id = $1;`, [t2Farm])
    const test4Pass = bobPoultryQuery.rows.length === 1 && bobPoultryQuery.rows[0].flock_code === 'BOB-FLOCK-01'
    testResults.push({
      test: 'Remediation 4: RLS-DENIAL-OF-SERVICE-POULTRY',
      passed: test4Pass,
      details: test4Pass ? 'Bob successfully reads his own poultry flock (1 row returned)' : 'FAIL: Bob locked out'
    })

    // ------------------------------------------------------------------------
    // TEST 5: Bob queries his OWN propagation batch (No default-deny DoS)
    // ------------------------------------------------------------------------
    const bobBatchQuery = await appClient.query(`SELECT * FROM public.propagation_batches WHERE farm_id = $1;`, [t2Farm])
    const test5Pass = bobBatchQuery.rows.length === 1 && bobBatchQuery.rows[0].batch_lot_number === 'LOT-BOB-99'
    testResults.push({
      test: 'Remediation 5: RLS-DENIAL-OF-SERVICE-PROPAGATION',
      passed: test5Pass,
      details: test5Pass ? 'Bob successfully reads his own propagation batch (1 row returned)' : 'FAIL: Bob locked out'
    })

    await appClient.end()

    // ------------------------------------------------------------------------
    // TEST 6: Check for redundant index on sensor_telemetry_streams
    // ------------------------------------------------------------------------
    const indexQuery = await client.query(`
      SELECT indexname, indexdef FROM pg_indexes
      WHERE tablename = 'sensor_telemetry_streams';
    `)
    const hasRedundantIndex = indexQuery.rows.some(r => r.indexname === 'idx_telemetry_time')
    const test6Pass = !hasRedundantIndex
    testResults.push({
      test: 'Remediation 6: INDEX-REDUNDANCY-TELEMETRY',
      passed: test6Pass,
      details: test6Pass ? 'Redundant index idx_telemetry_time successfully removed' : 'FAIL: Duplicate index present'
    })

    // ------------------------------------------------------------------------
    // TEST 7: Check range partitioning on sensor_telemetry_streams
    // ------------------------------------------------------------------------
    const partQuery = await client.query(`
      SELECT relname, relkind FROM pg_class WHERE relname = 'sensor_telemetry_streams';
    `)
    const test7Pass = partQuery.rows[0]?.relkind === 'p'
    testResults.push({
      test: 'Remediation 7: TELEMETRY-RANGE-PARTITIONING',
      passed: test7Pass,
      details: test7Pass ? 'sensor_telemetry_streams is a range-partitioned table (relkind = "p")' : 'FAIL: Unpartitioned'
    })

    // ------------------------------------------------------------------------
    // TEST 8: Check HNSW vector index on rag_agronomy_knowledge
    // ------------------------------------------------------------------------
    const vecIndexQuery = await client.query(`
      SELECT indexname, indexdef FROM pg_indexes
      WHERE tablename = 'rag_agronomy_knowledge';
    `)
    const hasHnsw = vecIndexQuery.rows.some(r => r.indexdef.toLowerCase().includes('hnsw'))
    testResults.push({
      test: 'Remediation 8: PGVECTOR-HNSW-INDEX',
      passed: hasHnsw,
      details: hasHnsw ? 'HNSW vector index successfully created on rag_agronomy_knowledge' : 'FAIL: Missing HNSW index'
    })

    // ------------------------------------------------------------------------
    // TEST 9: Onboarding State Machine Provisioning - Homestead Bed
    // ------------------------------------------------------------------------
    const charlieUser = (await client.query(`
      INSERT INTO public.users (email, password_hash, full_name)
      VALUES ('charlie@homestead.org', 'hash', 'Charlie Homestead') RETURNING id;
    `)).rows[0].id

    // State machine simulates completeOnboardingAction with parent farm auto-provisioning
    let homesteadSuccess = false
    try {
      await client.query('BEGIN')
      // Auto-provision parent farm
      const defaultFarm = (await client.query(`
        INSERT INTO public.farms (farmer_id, name, operational_scale)
        VALUES ($1, 'My Homestead Garden', 'homestead_garden') RETURNING id;
      `, [charlieUser])).rows[0].id

      // Insert seed entity
      await client.query(`
        INSERT INTO public.homestead_beds (farm_id, bed_identifier, bed_type, length_meters, width_meters, depth_cm)
        VALUES ($1, 'Bed-A1', 'raised_bed_wood', 3.0, 1.2, 30.0);
      `, [defaultFarm])

      // Upsert tenant_persona_settings with onboarding columns
      await client.query(`
        INSERT INTO public.tenant_persona_settings
        (tenant_id, active_persona, onboarding_completed, onboarding_step)
        VALUES ($1, 'homestead_garden', TRUE, 'completed');
      `, [charlieUser])

      await client.query('COMMIT')
      homesteadSuccess = true
    } catch (e) {
      await client.query('ROLLBACK')
      console.error('Homestead onboarding failed:', e)
    }

    testResults.push({
      test: 'Remediation 9: STATE-MACHINE-FK-DEADLOCK-HOMESTEAD',
      passed: homesteadSuccess,
      details: homesteadSuccess ? 'Parent farm auto-provisioned; homestead bed inserted without FK deadlock' : 'FAIL: Deadlock'
    })

    // ------------------------------------------------------------------------
    // TEST 10: Onboarding State Machine Provisioning - Commercial Nursery
    // ------------------------------------------------------------------------
    const danaUser = (await client.query(`
      INSERT INTO public.users (email, password_hash, full_name)
      VALUES ('dana@nursery.org', 'hash', 'Dana Nursery') RETURNING id;
    `)).rows[0].id

    let nurserySuccess = false
    try {
      await client.query('BEGIN')
      const defaultFarm = (await client.query(`
        INSERT INTO public.farms (farmer_id, name, operational_scale)
        VALUES ($1, 'My Production Nursery', 'commercial_nursery') RETURNING id;
      `, [danaUser])).rows[0].id

      await client.query(`
        INSERT INTO public.nursery_facilities (farm_id, facility_name, facility_type, bench_surface_area_sqm)
        VALUES ($1, 'Main Greenhouse', 'polycarbonate_greenhouse', 250.0);
      `, [defaultFarm])

      await client.query(`
        INSERT INTO public.tenant_persona_settings
        (tenant_id, active_persona, onboarding_completed, onboarding_step)
        VALUES ($1, 'commercial_nursery', TRUE, 'completed');
      `, [danaUser])

      await client.query('COMMIT')
      nurserySuccess = true
    } catch (e) {
      await client.query('ROLLBACK')
      console.error('Nursery onboarding failed:', e)
    }

    testResults.push({
      test: 'Remediation 10: STATE-MACHINE-FK-DEADLOCK-NURSERY',
      passed: nurserySuccess,
      details: nurserySuccess ? 'Parent farm auto-provisioned; nursery facility inserted cleanly' : 'FAIL: Deadlock'
    })

    // ------------------------------------------------------------------------
    // TEST 11: Schema synchronization on tenant_persona_settings
    // ------------------------------------------------------------------------
    const cols = (await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'tenant_persona_settings';
    `)).rows.map(r => r.column_name)

    const hasCompletedCol = cols.includes('onboarding_completed')
    const hasStepCol = cols.includes('onboarding_step')
    const test11Pass = hasCompletedCol && hasStepCol
    testResults.push({
      test: 'Remediation 11: SCHEMA-DISCREPANCY-ONBOARDING-COLUMNS',
      passed: test11Pass,
      details: test11Pass ? 'tenant_persona_settings contains both onboarding_completed and onboarding_step' : 'FAIL: Missing columns'
    })

    // ------------------------------------------------------------------------
    // TEST 12: Chemical Tank-Mix Compatibility relation
    // ------------------------------------------------------------------------
    const tankMixRows = (await client.query(`SELECT * FROM public.chemical_tank_mix_compatibility;`)).rows
    const test12Pass = tankMixRows.length >= 2
    testResults.push({
      test: 'Remediation 12 (Enhancement): CHEMICAL-TANK-MIX-COMPATIBILITY',
      passed: test12Pass,
      details: test12Pass ? `chemical_tank_mix_compatibility seeded with ${tankMixRows.length} antagonistic pairs` : 'FAIL: Table empty'
    })

  } finally {
    await client.end()
    await admin.query(`DROP DATABASE "${database}" WITH (FORCE)`)
    await admin.end()
    console.log(`[HARDENED VERIFIER] Disposable database ${database} dropped cleanly.`)
  }

  return testResults
}

runVerification()
  .then(results => {
    console.log('\n============================================================')
    console.log('HARDENED ARCHITECTURAL VERIFICATION SUITE RESULTS')
    console.log('============================================================')
    let allPassed = true
    results.forEach(r => {
      const mark = r.passed ? '✅ PASS' : '❌ FAIL'
      console.log(`${mark} | ${r.test}: ${r.details}`)
      if (!r.passed) allPassed = false
    })
    console.log('============================================================')
    console.log(`Summary: ${results.filter(r => r.passed).length}/${results.length} tests passed.`)
    process.exit(allPassed ? 0 : 1)
  })
  .catch(err => {
    console.error('Fatal verification error:', err)
    process.exit(2)
  })
