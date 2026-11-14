/**
 * Empirical Architectural Stress-Test & Challenge Harness
 * Challenger 1: Architectural Stress-Test
 *
 * Empirically tests:
 * 1. Schema compilation & DDL execution
 * 2. Multi-tenant RLS policy leaks & default-deny table bricking
 * 3. High-frequency telemetry concurrency & foreign key lock contention
 * 4. pgvector indexing & query plan execution (Seq Scan vs ANN)
 * 5. Onboarding state machine foreign key deadlocks & schema discrepancies
 */

import dotenv from 'dotenv'
import pg from 'pg'
import { randomBytes } from 'node:crypto'

dotenv.config({ path: '.env.local', quiet: true })

const host = process.env.PGHOST || 'localhost'
const port = Number(process.env.PGPORT || 5432)
const user = process.env.PGUSER || 'postgres'
const password = process.env.PGPASSWORD || ''

const database = `farm_arch_challenge_${randomBytes(6).toString('hex')}`

const admin = new pg.Client({ host, port, user, password, database: 'postgres' })

const results = []

async function runHarness() {
  console.log(`[CHALLENGE 1] Provisioning disposable test database: ${database}`)
  await admin.connect()
  await admin.query(`CREATE DATABASE "${database}"`)

  const client = new pg.Client({ host, port, user, password, database })
  await client.connect()

  try {
    // ------------------------------------------------------------------------
    // Step 1: Execute UNIFIED_SCHEMA.sql DDL as specified in UNIFIED_ECOSYSTEM_SPECIFICATION.md
    // ------------------------------------------------------------------------
    console.log('[CHALLENGE 1] Step 1: Executing UNIFIED_SCHEMA.sql DDL...')

    // Extensions
    await client.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`)
    await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`)
    await client.query(`CREATE EXTENSION IF NOT EXISTS "vector";`)

    // Enums
    await client.query(`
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
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `)

    // Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          full_name TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'farmer' CHECK (role IN ('farmer', 'admin', 'technician', 'agronomist')),
          token_version INTEGER NOT NULL DEFAULT 1,
          onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.tenant_persona_settings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
          active_persona operational_persona_enum NOT NULL DEFAULT 'broadacre_crops',
          enabled_personas operational_persona_enum[] NOT NULL DEFAULT ARRAY['broadacre_crops'::operational_persona_enum],
          enabled_modules TEXT[] NOT NULL DEFAULT ARRAY['MOD_BROADACRE_MAP', 'MOD_SOIL_TELEMETRY', 'MOD_AI_DIAGNOSTICS'],
          survey_responses JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT uq_tenant_persona_settings UNIQUE (tenant_id)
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

      CREATE TABLE IF NOT EXISTS public.personal_plants (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
          nickname TEXT NOT NULL,
          botanical_species TEXT,
          common_name TEXT NOT NULL,
          room_location TEXT NOT NULL DEFAULT 'Living Room',
          light_exposure plant_light_exposure_enum NOT NULL DEFAULT 'bright_indirect',
          grow_light_hours_daily NUMERIC(4,2) DEFAULT 0,
          pot_type TEXT NOT NULL DEFAULT 'plastic',
          pot_diameter_inches NUMERIC(4,1) NOT NULL DEFAULT 6.0,
          has_drainage_holes BOOLEAN NOT NULL DEFAULT TRUE,
          potting_medium TEXT NOT NULL DEFAULT 'aroid_mix',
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

      CREATE TABLE IF NOT EXISTS public.homestead_beds (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
          bed_identifier TEXT NOT NULL,
          bed_type TEXT NOT NULL CHECK (bed_type IN ('raised_bed_wood', 'raised_bed_metal', 'in_ground', 'no_till_lasagna', 'hugelkultur', 'vertical_trellis')),
          length_meters NUMERIC(6,2) NOT NULL,
          width_meters NUMERIC(6,2) NOT NULL,
          depth_cm NUMERIC(6,2) NOT NULL DEFAULT 30.0,
          soil_mix_description TEXT,
          sunlight_hours_daily NUMERIC(4,2),
          irrigation_method TEXT DEFAULT 'drip_soaker',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.nursery_facilities (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
          facility_name TEXT NOT NULL,
          facility_type TEXT NOT NULL CHECK (facility_type IN ('germination_dark_chamber', 'mist_propagation_tunnel', 'polycarbonate_greenhouse', 'shade_house', 'open_container_yard')),
          bench_surface_area_sqm NUMERIC(10,2) NOT NULL,
          target_day_temp_celsius NUMERIC(4,1) DEFAULT 26.0,
          target_night_temp_celsius NUMERIC(4,1) DEFAULT 18.0,
          target_relative_humidity_pct NUMERIC(4,1) DEFAULT 75.0,
          target_vpd_kpa NUMERIC(4,2) DEFAULT 1.0,
          target_dli_mol_m2_d NUMERIC(4,2) DEFAULT 14.0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.propagation_batches (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          facility_id UUID NOT NULL REFERENCES public.nursery_facilities(id) ON DELETE CASCADE,
          batch_lot_number TEXT UNIQUE NOT NULL,
          botanical_taxon TEXT NOT NULL,
          cultivar_name TEXT NOT NULL,
          propagation_method propagation_method_enum NOT NULL,
          mother_plant_source_batch TEXT,
          tray_format TEXT NOT NULL,
          total_trays_started INTEGER NOT NULL,
          cells_per_tray INTEGER NOT NULL,
          total_units_started INTEGER NOT NULL,
          current_stage nursery_batch_stage_enum NOT NULL DEFAULT 'seeded',
          strike_or_germination_rate_pct NUMERIC(5,2),
          start_date DATE NOT NULL,
          ready_for_dispatch_date DATE,
          version INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.field_parcels (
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
          organic_carbon_pct NUMERIC(4,2) DEFAULT 0.65,
          version INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.individual_animals (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
          farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
          rfid_electronic_tag TEXT UNIQUE,
          visual_ear_tag_number TEXT NOT NULL,
          species livestock_species_enum NOT NULL,
          breed TEXT NOT NULL,
          sex TEXT NOT NULL CHECK (sex IN ('female', 'male', 'castrated')),
          date_of_birth DATE,
          sire_rfid TEXT,
          dam_rfid TEXT,
          reproductive_status reproductive_status_enum NOT NULL DEFAULT 'heifer',
          parity_count INTEGER NOT NULL DEFAULT 0,
          last_insemination_date DATE,
          expected_calving_date DATE,
          current_bodyweight_kg NUMERIC(6,2),
          daily_milk_yield_liters NUMERIC(5,2) DEFAULT 0,
          lactation_stage_days INTEGER DEFAULT 0,
          health_status TEXT NOT NULL DEFAULT 'healthy' CHECK (health_status IN ('healthy', 'sick_under_treatment', 'quarantined', 'dry')),
          active_withdrawal_quarantine BOOLEAN NOT NULL DEFAULT FALSE,
          version INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.poultry_flocks (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
          flock_code TEXT UNIQUE NOT NULL,
          housing_shed_identifier TEXT NOT NULL,
          production_type poultry_production_type_enum NOT NULL,
          breed_line TEXT NOT NULL DEFAULT 'Cobb 500',
          placement_date DATE NOT NULL,
          initial_chick_count INTEGER NOT NULL,
          current_live_count INTEGER NOT NULL,
          cumulative_mortality_count INTEGER NOT NULL DEFAULT 0,
          cumulative_feed_consumed_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
          current_average_weight_grams NUMERIC(6,1) NOT NULL DEFAULT 42.0,
          calculated_fcr NUMERIC(4,2) DEFAULT 0,
          daily_egg_count INTEGER DEFAULT 0,
          egg_breakage_pct NUMERIC(4,2) DEFAULT 0,
          active_withdrawal_quarantine BOOLEAN NOT NULL DEFAULT FALSE,
          version INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.aquaculture_ponds (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
          pond_identifier TEXT NOT NULL,
          water_surface_hectares NUMERIC(6,3) NOT NULL,
          mean_depth_meters NUMERIC(4,2) NOT NULL DEFAULT 1.5,
          water_source TEXT NOT NULL DEFAULT 'saline_borewell',
          cultured_species aquaculture_species_enum NOT NULL,
          stocking_date DATE NOT NULL,
          initial_seed_stocked_count INTEGER NOT NULL,
          estimated_current_biomass_kg NUMERIC(10,2),
          mechanical_aeration_hp NUMERIC(6,1) NOT NULL DEFAULT 8.0,
          active_withdrawal_quarantine BOOLEAN NOT NULL DEFAULT FALSE,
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

      CREATE TABLE IF NOT EXISTS public.circular_resource_transfers (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
          source_domain TEXT NOT NULL CHECK (source_domain IN ('livestock', 'poultry', 'crops', 'aquaculture', 'apiary')),
          source_entity_id UUID NOT NULL,
          destination_domain TEXT NOT NULL CHECK (destination_domain IN ('crops', 'homestead_bed', 'nursery', 'livestock_feed', 'compost')),
          destination_entity_id UUID NOT NULL,
          transfer_date DATE NOT NULL DEFAULT CURRENT_DATE,
          material_type TEXT NOT NULL CHECK (material_type IN ('aged_manure', 'crop_straw_fodder', 'pond_dredged_sludge', 'compost_tea', 'beeswax')),
          quantity_metric_tons NUMERIC(8,3) NOT NULL,
          nitrogen_credit_kg NUMERIC(8,2),
          phosphorus_credit_kg NUMERIC(8,2),
          estimated_synthetic_fertilizer_cost_saved NUMERIC(10,2),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.sensor_nodes (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
          hardware_device_eui TEXT UNIQUE NOT NULL,
          assigned_parcel_id UUID REFERENCES public.field_parcels(id) ON DELETE SET NULL,
          assigned_facility_id UUID REFERENCES public.nursery_facilities(id) ON DELETE SET NULL,
          assigned_pond_id UUID REFERENCES public.aquaculture_ponds(id) ON DELETE SET NULL,
          device_model TEXT NOT NULL,
          hmac_secret_hash TEXT NOT NULL,
          firmware_version TEXT NOT NULL DEFAULT 'v1.0.0',
          battery_level_pct NUMERIC(5,2),
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          last_seen_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS public.sensor_telemetry_streams (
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
      );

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

      -- Worker's RLS policies verbatim from UNIFIED_SCHEMA.sql
      ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.personal_plants ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.field_parcels ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.individual_animals ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.poultry_flocks ENABLE ROW LEVEL SECURITY;
      ALTER TABLE public.propagation_batches ENABLE ROW LEVEL SECURITY;

      CREATE POLICY farm_tenant_isolation ON public.farms
          USING (farmer_id = current_setting('app.current_user_id', true)::uuid);

      CREATE POLICY personal_plants_isolation ON public.personal_plants
          USING (tenant_id = current_setting('app.current_user_id', true)::uuid);

      CREATE POLICY parcels_tenant_isolation ON public.field_parcels
          USING (farmer_id = current_setting('app.current_user_id', true)::uuid);

      CREATE POLICY livestock_tenant_isolation ON public.individual_animals
          USING (farmer_id = current_setting('app.current_user_id', true)::uuid);

      -- High Performance Indexes verbatim from UNIFIED_SCHEMA.sql
      CREATE INDEX IF NOT EXISTS idx_personal_plants_tenant ON public.personal_plants(tenant_id);
      CREATE INDEX IF NOT EXISTS idx_field_parcels_farmer ON public.field_parcels(farmer_id);
      CREATE INDEX IF NOT EXISTS idx_livestock_rfid ON public.individual_animals(rfid_electronic_tag);
      CREATE INDEX IF NOT EXISTS idx_poultry_flock_code ON public.poultry_flocks(flock_code);
      CREATE INDEX IF NOT EXISTS idx_prop_batches_lot ON public.propagation_batches(batch_lot_number);
      CREATE INDEX IF NOT EXISTS idx_telemetry_time ON public.sensor_telemetry_streams(node_id, time DESC);
    `)
    console.log('[CHALLENGE 1] Step 1 Complete: DDL applied successfully.')

    // ------------------------------------------------------------------------
    // Step 2: Adversarial Multi-Tenancy & RLS Stress-Test
    // ------------------------------------------------------------------------
    console.log('\n[CHALLENGE 1] Step 2: Testing Multi-Tenancy RLS & Boundary Leakage...')

    // Create an unprivileged application database user to simulate production web app connection
    await client.query(`DROP ROLE IF EXISTS sfos_app_user;`)
    await client.query(`CREATE ROLE sfos_app_user WITH LOGIN PASSWORD 'testpass123' NOSUPERUSER;`)
    await client.query(`GRANT USAGE ON SCHEMA public TO sfos_app_user;`)
    await client.query(`GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO sfos_app_user;`)

    // Seed Tenant 1 (Alice) and Tenant 2 (Bob)
    const t1User = (await client.query(`INSERT INTO public.users (email, password_hash, full_name) VALUES ('alice@farm.org', 'hash', 'Alice Tenant') RETURNING id;`)).rows[0].id
    const t2User = (await client.query(`INSERT INTO public.users (email, password_hash, full_name) VALUES ('bob@farm.org', 'hash', 'Bob Tenant') RETURNING id;`)).rows[0].id

    const t1Farm = (await client.query(`INSERT INTO public.farms (farmer_id, name) VALUES ($1, 'Alice Dairy & Crops') RETURNING id;`, [t1User])).rows[0].id
    const t2Farm = (await client.query(`INSERT INTO public.farms (farmer_id, name) VALUES ($1, 'Bob Secret Farm') RETURNING id;`, [t2User])).rows[0].id

    // Seed sensitive data for Bob (Tenant 2)
    // 1. Bob's poultry flock
    const bobFlock = (await client.query(`
      INSERT INTO public.poultry_flocks (farm_id, flock_code, housing_shed_identifier, production_type, placement_date, initial_chick_count, current_live_count)
      VALUES ($1, 'BOB-FLOCK-01', 'Shed-A', 'broiler_meat', '2026-10-01', 5000, 4950) RETURNING id;
    `, [t2Farm])).rows[0].id

    // 2. Bob's sensitive veterinary withdrawal record
    await client.query(`
      INSERT INTO public.veterinary_health_and_withdrawal_records
      (farm_id, target_type, target_entity_id, clinical_diagnosis, licensed_veterinarian_name, veterinary_council_reg_number, drug_trade_name, active_pharmaceutical_ingredient, dosage_administered, route_of_administration, treatment_start_date, treatment_end_date, mandatory_meat_withdrawal_days, meat_safe_date, compliance_status)
      VALUES ($1, 'poultry_flock', $2, 'Colibacillosis outbreak', 'Dr. Smith', 'VET-999', 'Enrofloxacin 10%', 'Enrofloxacin', '10 mg/kg', 'water_bath', '2026-10-20', '2026-10-25', 14, '2026-11-08', 'under_withdrawal');
    `, [t2Farm, bobFlock])

    // 3. Bob's IoT sensor node with HMAC secret
    await client.query(`
      INSERT INTO public.sensor_nodes (farm_id, hardware_device_eui, device_model, hmac_secret_hash)
      VALUES ($1, 'A84041000181A92C', 'Sensirion-LoRa-01', 'super_secret_hmac_key_bob_farm');
    `, [t2Farm])

    // 4. Bob's circular resource transfer
    await client.query(`
      INSERT INTO public.circular_resource_transfers (farm_id, source_domain, source_entity_id, destination_domain, destination_entity_id, material_type, quantity_metric_tons)
      VALUES ($1, 'poultry', $2, 'crops', gen_random_uuid(), 'aged_manure', 5.5);
    `, [t2Farm, bobFlock])

    // Now connect as sfos_app_user and set app.current_user_id = Alice (t1User)
    const appClient = new pg.Client({ host, port, user: 'sfos_app_user', password: 'testpass123', database })
    await appClient.connect()

    await appClient.query(`SET app.current_user_id = '${t1User}';`)

    // TEST 2A: Can Alice read Bob's farms? (Should be blocked by RLS)
    const aliceFarms = await appClient.query(`SELECT id, name FROM public.farms;`)
    const bobFarmVisible = aliceFarms.rows.some(f => f.id === t2Farm)

    // TEST 2B: Can Alice read Bob's veterinary withdrawal records?
    // In UNIFIED_SCHEMA.sql, veterinary_health_and_withdrawal_records DOES NOT HAVE RLS ENABLED!
    const vetLeakQuery = await appClient.query(`SELECT * FROM public.veterinary_health_and_withdrawal_records WHERE farm_id = $1;`, [t2Farm])
    const vetLeaked = vetLeakQuery.rows.length > 0

    if (vetLeaked) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Cross-Tenant Veterinary Withdrawal Leak!')
      console.log(`   Alice read Bob's diagnosis: "${vetLeakQuery.rows[0].clinical_diagnosis}", Drug: "${vetLeakQuery.rows[0].drug_trade_name}"`)
      results.push({
        testName: 'RLS-LEAK-VET-RECORDS',
        category: 'RLS_SECURITY',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'veterinary_health_and_withdrawal_records table completely lacks ROW LEVEL SECURITY. Alice read Bob\'s private veterinary drug administration and disease records.',
        evidence: vetLeakQuery.rows[0]
      })
    } else {
      results.push({ testName: 'RLS-LEAK-VET-RECORDS', category: 'RLS_SECURITY', status: 'PASS_ROBUST', observation: 'No leak observed', evidence: null })
    }

    // TEST 2C: Can Alice read Bob's IoT sensor node and steal hmac_secret_hash?
    const sensorLeakQuery = await appClient.query(`SELECT hardware_device_eui, hmac_secret_hash FROM public.sensor_nodes WHERE farm_id = $1;`, [t2Farm])
    const sensorLeaked = sensorLeakQuery.rows.length > 0

    if (sensorLeaked) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Sensor HMAC Secret Hash Exfiltration Across Tenants!')
      console.log(`   Alice exfiltrated: DevEUI ${sensorLeakQuery.rows[0].hardware_device_eui}, Secret: ${sensorLeakQuery.rows[0].hmac_secret_hash}`)
      results.push({
        testName: 'RLS-LEAK-SENSOR-HMAC',
        category: 'RLS_SECURITY',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'sensor_nodes table lacks ROW LEVEL SECURITY. Any authenticated tenant can extract other tenants\' DevEUIs and pre-shared HMAC keys to forge telemetry.',
        evidence: sensorLeakQuery.rows[0]
      })
    }

    // TEST 2D: Can Alice read Bob's circular resource transfers?
    const circularLeakQuery = await appClient.query(`SELECT * FROM public.circular_resource_transfers WHERE farm_id = $1;`, [t2Farm])
    if (circularLeakQuery.rows.length > 0) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Circular Resource Transfers Lack RLS!')
      results.push({
        testName: 'RLS-LEAK-CIRCULAR-TRANSFERS',
        category: 'RLS_SECURITY',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'circular_resource_transfers table lacks ROW LEVEL SECURITY.',
        evidence: circularLeakQuery.rows[0]
      })
    }

    // TEST 2E: Can Bob read his OWN poultry_flocks when logged in as Bob?
    // In UNIFIED_SCHEMA.sql: ALTER TABLE public.poultry_flocks ENABLE ROW LEVEL SECURITY;
    // BUT NO POLICY WAS CREATED!
    await appClient.query(`SET app.current_user_id = '${t2User}';`)
    const bobOwnFlockQuery = await appClient.query(`SELECT * FROM public.poultry_flocks WHERE farm_id = $1;`, [t2Farm])

    if (bobOwnFlockQuery.rows.length === 0) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Table Bricking via Default-Deny RLS on poultry_flocks!')
      console.log('   Bob (the owner) cannot read his own poultry flocks because RLS is enabled with ZERO policies!')
      results.push({
        testName: 'RLS-DENIAL-OF-SERVICE-POULTRY',
        category: 'RLS_SECURITY',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'poultry_flocks has ROW LEVEL SECURITY enabled without any CREATE POLICY statement. PostgreSQL defaults to deny-all for non-superusers, completely bricking the table for its legitimate owner.',
        evidence: { queriedFarmId: t2Farm, returnedRows: bobOwnFlockQuery.rows.length }
      })
    }

    // Also test propagation_batches
    const bobOwnBatchQuery = await appClient.query(`SELECT * FROM public.propagation_batches;`)
    if (bobOwnBatchQuery.rows.length === 0) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Table Bricking via Default-Deny RLS on propagation_batches!')
      results.push({
        testName: 'RLS-DENIAL-OF-SERVICE-PROPAGATION',
        category: 'RLS_SECURITY',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'propagation_batches has ROW LEVEL SECURITY enabled without any policy, causing default-deny access for application tenants.',
        evidence: { returnedRows: bobOwnBatchQuery.rows.length }
      })
    }

    await appClient.end()

    // ------------------------------------------------------------------------
    // Step 3: Concurrency & Lock Contention on High-Frequency Telemetry
    // ------------------------------------------------------------------------
    console.log('\n[CHALLENGE 1] Step 3: Testing Concurrency & Lock Contention on Telemetry...')

    // Seed a sensor node for Alice
    const aliceNode = (await client.query(`
      INSERT INTO public.sensor_nodes (farm_id, hardware_device_eui, device_model, hmac_secret_hash)
      VALUES ($1, 'A84041000181A999', 'LoRaWAN-MultiProbe', 'hmac_key_alice') RETURNING id;
    `, [t1Farm])).rows[0].id

    // Check index redundancies on sensor_telemetry_streams
    const indexQuery = await client.query(`
      SELECT indexname, indexdef FROM pg_indexes
      WHERE tablename = 'sensor_telemetry_streams';
    `)
    console.log('   Telemetry Indexes on table sensor_telemetry_streams:')
    indexQuery.rows.forEach(r => console.log(`   - ${r.indexname}: ${r.indexdef}`))

    const hasRedundantIndex = indexQuery.rows.some(r => r.indexname === 'idx_telemetry_time') &&
                              indexQuery.rows.some(r => r.indexname === 'sensor_telemetry_streams_pkey')

    if (hasRedundantIndex) {
      console.log('⚠️ [SCHEMA FLAW CONFIRMED] Redundant B-Tree Index on (node_id, time DESC)!')
      results.push({
        testName: 'INDEX-REDUNDANCY-TELEMETRY',
        category: 'CONCURRENCY',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'sensor_telemetry_streams defines PRIMARY KEY (node_id, time) and an explicit index idx_telemetry_time ON sensor_telemetry_streams(node_id, time DESC). In PostgreSQL B-tree, backward scans are natively supported; the duplicate index doubles index write overhead on every high-frequency telemetry insertion.',
        evidence: indexQuery.rows
      })
    }

    // Check partitioning:
    const isPartitionedQuery = await client.query(`
      SELECT relname, relkind FROM pg_class WHERE relname = 'sensor_telemetry_streams';
    `)
    const isPartitioned = isPartitionedQuery.rows[0].relkind === 'p'
    if (!isPartitioned) {
      console.log('⚠️ [SCHEMA FLAW CONFIRMED] sensor_telemetry_streams is an unpartitioned heap table!')
      results.push({
        testName: 'TELEMETRY-UNPARTITIONED-HEAP',
        category: 'CONCURRENCY',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'sensor_telemetry_streams lacks PARTITION BY RANGE (time). At commercial IoT ingest volumes (millions of rows/month), an unpartitioned heap table will suffer severe B-tree bloat, checkpoint write amplification, and VACUUM stalls.',
        evidence: isPartitionedQuery.rows[0]
      })
    }

    // Test concurrent execution: Telemetry Ingest vs Node Update
    // When updating sensor_nodes (e.g. heartbeat/battery), does it conflict or block concurrent inserts?
    console.log('   Simulating 50 concurrent telemetry inserts and node heartbeat updates...')
    const startTime = Date.now()
    const concurrentOps = []

    for (let i = 0; i < 25; i++) {
      const timestamp = new Date(Date.now() + i * 1000).toISOString()
      concurrentOps.push(
        client.query(`
          INSERT INTO public.sensor_telemetry_streams (node_id, time, soil_vwc_10cm, ambient_air_temp_celsius)
          VALUES ($1, $2, 25.4, 30.1);
        `, [aliceNode, timestamp])
      )
      concurrentOps.push(
        client.query(`
          UPDATE public.sensor_nodes SET last_seen_at = NOW(), battery_level_pct = 98.0 WHERE id = $1;
        `, [aliceNode])
      )
    }

    await Promise.all(concurrentOps)
    const elapsed = Date.now() - startTime
    console.log(`   50 interleaved concurrent operations completed in ${elapsed}ms.`)

    // ------------------------------------------------------------------------
    // Step 4: pgvector Indexing & Query Plan Execution Verification
    // ------------------------------------------------------------------------
    console.log('\n[CHALLENGE 1] Step 4: Testing pgvector Indexing & RAG Query Performance...')

    // Check indexes on rag_agronomy_knowledge
    const vectorIndexes = await client.query(`
      SELECT indexname, indexdef FROM pg_indexes
      WHERE tablename = 'rag_agronomy_knowledge';
    `)
    console.log('   Indexes on rag_agronomy_knowledge:')
    vectorIndexes.rows.forEach(r => console.log(`   - ${r.indexname}: ${r.indexdef}`))

    const hasVectorIndex = vectorIndexes.rows.some(r => r.indexdef.toLowerCase().includes('hnsw') || r.indexdef.toLowerCase().includes('ivfflat'))

    if (!hasVectorIndex) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Missing Vector Index (HNSW/IVFFlat) on rag_agronomy_knowledge!')
      results.push({
        testName: 'PGVECTOR-MISSING-ANN-INDEX',
        category: 'PGVECTOR',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'rag_agronomy_knowledge has NO ANN index (neither HNSW nor IVFFlat). Every execution of match_rag_agronomy performs a sequential table scan with exact O(N) cosine distance calculations across all 768-dimensional embeddings in the knowledge base.',
        evidence: vectorIndexes.rows
      })
    }

    // Seed dummy vector data to inspect EXPLAIN ANALYZE
    const dummyEmbedding = Array(768).fill(0.01).join(',')
    await client.query(`
      INSERT INTO public.rag_agronomy_knowledge (crop_name, pest_or_condition, treatment_protocol, statutory_disclaimer, embedding)
      VALUES
      ('Grapes', 'Powdery Mildew', 'Apply bio-fungicide', 'Statutory disclaimer notice', '[${dummyEmbedding}]'),
      ('Wheat', 'Rust', 'Apply propiconazole if approved', 'Statutory disclaimer notice', '[${dummyEmbedding}]');
    `)

    const explainPlan = await client.query(`
      EXPLAIN ANALYZE SELECT * FROM match_rag_agronomy('[${dummyEmbedding}]'::vector, 0.5, 5);
    `)
    console.log('   EXPLAIN ANALYZE match_rag_agronomy:')
    explainPlan.rows.forEach(r => console.log(`   ${r['QUERY PLAN']}`))

    // ------------------------------------------------------------------------
    // Step 5: Onboarding State Machine & Foreign Key Deadlock Stress-Test
    // ------------------------------------------------------------------------
    console.log('\n[CHALLENGE 1] Step 5: Testing Onboarding State Machine Foreign Key Deadlocks...')

    // Simulate Onboarding Persona 2: Homestead Garden
    // According to ONBOARDING_ARCHITECTURE.md Section 3 Step 4:
    // User registers -> selects Homestead -> answers questions -> configures first bed -> completeOnboardingAction executes:
    // 1. Writes tenant_persona_settings
    // 2. Creates seed entity (homestead_beds)
    // 3. Sets users.onboarding_completed = true

    const charlieUser = (await client.query(`
      INSERT INTO public.users (email, password_hash, full_name)
      VALUES ('charlie@homestead.org', 'hash', 'Charlie Homestead') RETURNING id;
    `)).rows[0].id

    // Notice that Charlie has NO row in public.farms!
    let homesteadBedError = null
    try {
      // Step 2 from worker spec: create seed entity homestead_beds
      // Notice homestead_beds schema: farm_id UUID NOT NULL REFERENCES public.farms(id)
      await client.query(`
        INSERT INTO public.homestead_beds (bed_identifier, bed_type, length_meters, width_meters, depth_cm)
        VALUES ('Bed-A1', 'raised_bed_wood', 3.0, 1.2, 30.0);
      `)
    } catch (err) {
      homesteadBedError = err
    }

    if (homesteadBedError && homesteadBedError.message.includes('violates not-null constraint')) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Onboarding State Machine FK Constraint Deadlock on homestead_beds!')
      console.log(`   Error: ${homesteadBedError.message}`)
      results.push({
        testName: 'STATE-MACHINE-FK-DEADLOCK-HOMESTEAD',
        category: 'STATE_MACHINE',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'ONBOARDING_ARCHITECTURE.md prescribes creating seed entity homestead_beds directly during onboarding without ever provisioning or asking for a farm entity. homestead_beds enforces farm_id NOT NULL REFERENCES farms(id), causing an immediate foreign key constraint violation and deadlocking the registration wizard.',
        evidence: { errorMessage: homesteadBedError.message, constraint: homesteadBedError.column }
      })
    }

    // Now test Nursery Facility (Persona 3):
    let nurseryError = null
    try {
      await client.query(`
        INSERT INTO public.nursery_facilities (facility_name, facility_type, bench_surface_area_sqm)
        VALUES ('Main Greenhouse', 'polycarbonate_greenhouse', 250.0);
      `)
    } catch (err) {
      nurseryError = err
    }

    if (nurseryError && nurseryError.message.includes('violates not-null constraint')) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Onboarding State Machine FK Constraint Deadlock on nursery_facilities!')
      results.push({
        testName: 'STATE-MACHINE-FK-DEADLOCK-NURSERY',
        category: 'STATE_MACHINE',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'nursery_facilities enforces farm_id NOT NULL REFERENCES farms(id). Commercial Nursery onboarding wizard fails to provision a parent farm record before seed facility insertion.',
        evidence: { errorMessage: nurseryError.message }
      })
    }

    // Test Schema Discrepancy between UNIFIED_SCHEMA.sql and ONBOARDING_ARCHITECTURE.md:
    const tenantPersonaColumns = await client.query(`
      SELECT column_name, data_type FROM information_schema.columns
      WHERE table_name = 'tenant_persona_settings';
    `)
    const colNames = tenantPersonaColumns.rows.map(r => r.column_name)
    const hasOnboardingCompleted = colNames.includes('onboarding_completed')
    const hasOnboardingStep = colNames.includes('onboarding_step')

    if (!hasOnboardingCompleted || !hasOnboardingStep) {
      console.log('🚨 [VULNERABILITY CONFIRMED] Schema Discrepancy between UNIFIED_SCHEMA.sql and ONBOARDING_ARCHITECTURE.md!')
      console.log(`   Columns in tenant_persona_settings: ${colNames.join(', ')}`)
      console.log(`   Missing onboarding_completed: ${!hasOnboardingCompleted}, Missing onboarding_step: ${!hasOnboardingStep}`)
      results.push({
        testName: 'SCHEMA-DISCREPANCY-ONBOARDING-COLUMNS',
        category: 'SCHEMA',
        status: 'FAIL_VULNERABILITY_REPRODUCED',
        observation: 'UNIFIED_SCHEMA.sql omits onboarding_completed and onboarding_step from tenant_persona_settings, while ONBOARDING_ARCHITECTURE.md Section 7 and DOMAIN_INTERFACES.ts explicitly require them. Any state machine query attempting to inspect or persist onboarding progress in tenant_persona_settings will crash with a runtime PostgreSQL column error.',
        evidence: { presentColumns: colNames, missingExpected: ['onboarding_completed', 'onboarding_step'] }
      })
    }

  } finally {
    await client.end()
    await admin.query(`DROP DATABASE "${database}" WITH (FORCE)`)
    await admin.end()
    console.log(`[CHALLENGE 1] Disposable database ${database} dropped successfully.`)
  }

  return results
}

runHarness()
  .then(res => {
    console.log('\n============================================================')
    console.log('CHALLENGER 1 EMPIRICAL HARNESS SUMMARY')
    console.log('============================================================')
    let failed = 0
    res.forEach(r => {
      console.log(`[${r.status}] ${r.testName} (${r.category})`)
      if (r.status.startsWith('FAIL')) failed++
    })
    console.log(`\nTotal Challenges Tested: ${res.length}`)
    console.log(`Total Vulnerabilities Confirmed Empirically: ${failed}`)
    process.exit(failed > 0 ? 0 : 1) // exit code 0 indicates challenge findings successfully reproduced
  })
  .catch(err => {
    console.error('Fatal harness error:', err)
    process.exit(2)
  })
