-- ===================================================
-- Smart Farm OS — Complete Local PostgreSQL Schema
-- Native PostgreSQL 18 + Local pgvector
-- ===================================================

-- Enable Vector Extension
CREATE EXTENSION IF NOT EXISTS vector;

-- ===================================================
-- 1. LOCAL USERS & AUTHENTICATION
-- ===================================================
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT DEFAULT 'farmer',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================
-- 2. FARMER PROFILES
-- ===================================================
CREATE TABLE IF NOT EXISTS public.farmer_profiles (
    id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    village TEXT,
    district TEXT,
    state TEXT DEFAULT 'Maharashtra',
    aadhar_last_four TEXT,
    land_holding_acres NUMERIC,
    farming_type TEXT DEFAULT 'mixed',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================
-- 3. FARMS & PLOTS
-- ===================================================
CREATE TABLE IF NOT EXISTS public.farms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    location_lat NUMERIC,
    location_lng NUMERIC,
    total_area_acres NUMERIC,
    soil_type TEXT,
    water_source TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.plots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farm_id UUID REFERENCES public.farms(id) ON DELETE CASCADE,
    farmer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    area_acres NUMERIC,
    current_crop TEXT,
    crop_stage TEXT,
    sowing_date DATE,
    expected_harvest_date DATE,
    boundary_geojson JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================
-- 4. DAILY LOGS (with local pgvector embeddings)
-- ===================================================
CREATE TABLE IF NOT EXISTS public.daily_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plot_id UUID REFERENCES public.plots(id) ON DELETE CASCADE,
    farmer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    log_date DATE DEFAULT CURRENT_DATE,
    weather_condition TEXT,
    temperature_celsius NUMERIC,
    humidity_percentage NUMERIC,
    soil_moisture_percentage NUMERIC,
    rainfall_mm NUMERIC,
    pest_observed BOOLEAN DEFAULT FALSE,
    pest_description TEXT,
    disease_observed BOOLEAN DEFAULT FALSE,
    disease_description TEXT,
    activities_performed TEXT[],
    notes TEXT,
    ai_analysis TEXT,
    ai_recommendations TEXT[],
    image_urls TEXT[],
    embedding VECTOR(768),
    local_embedding VECTOR(768),
    local_embedding_model TEXT,
    pipeline_status TEXT NOT NULL DEFAULT 'pending',
    image_descriptions TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.daily_log_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    log_id UUID NOT NULL REFERENCES public.daily_logs(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
    image_data BYTEA NOT NULL,
    description TEXT,
    vision_model TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.daily_log_pipeline_events (
    id BIGSERIAL PRIMARY KEY,
    log_id UUID NOT NULL REFERENCES public.daily_logs(id) ON DELETE CASCADE,
    farmer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('running', 'complete', 'unavailable', 'failed')),
    message TEXT NOT NULL,
    model TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ===================================================
-- 5. LIVESTOCK
-- ===================================================
CREATE TABLE IF NOT EXISTS public.livestock (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    animal_type TEXT NOT NULL,
    breed TEXT,
    count INTEGER DEFAULT 1,
    age_months INTEGER,
    health_status TEXT DEFAULT 'healthy',
    purchase_price NUMERIC,
    current_market_rate NUMERIC,
    milk_yield_liters_per_day NUMERIC,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================
-- 6. INVENTORY
-- ===================================================
CREATE TABLE IF NOT EXISTS public.inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL,
    item_name TEXT NOT NULL,
    quantity NUMERIC,
    unit TEXT,
    purchase_price NUMERIC,
    storage_location TEXT,
    expiry_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================
-- 7. SCHEMES (with local pgvector embeddings)
-- ===================================================
CREATE TABLE IF NOT EXISTS public.schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    scheme_type TEXT NOT NULL,
    category TEXT,
    provider TEXT,
    eligibility_criteria JSONB,
    benefit_amount TEXT,
    application_url TEXT,
    deadline DATE,
    is_active BOOLEAN DEFAULT TRUE,
    source_url TEXT,
    last_verified TIMESTAMPTZ DEFAULT NOW(),
    embedding VECTOR(768),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================
-- 8. CHAT SESSIONS & MESSAGES
-- ===================================================
CREATE TABLE IF NOT EXISTS public.chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    title TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    image_urls TEXT[],
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================
-- 9. MARKET PRICE CACHE
-- ===================================================
CREATE TABLE IF NOT EXISTS public.market_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    commodity TEXT NOT NULL,
    variety TEXT,
    market_name TEXT,
    district TEXT,
    state TEXT,
    min_price NUMERIC,
    max_price NUMERIC,
    modal_price NUMERIC,
    price_date DATE,
    fetched_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================
-- 10. LOCAL VECTOR SEARCH FUNCTIONS
-- ===================================================
CREATE OR REPLACE FUNCTION match_daily_logs(
    query_embedding VECTOR(768),
    match_threshold FLOAT,
    match_count INT,
    p_farmer_id UUID
) RETURNS TABLE (
    id UUID, plot_name TEXT, notes TEXT, ai_analysis TEXT,
    log_date DATE, similarity FLOAT
) LANGUAGE sql STABLE AS $$
    SELECT dl.id, COALESCE(p.name, 'Unknown Plot') as plot_name, dl.notes, dl.ai_analysis,
           dl.log_date, (1 - (dl.embedding <=> query_embedding))::FLOAT as similarity
    FROM daily_logs dl
    LEFT JOIN plots p ON dl.plot_id = p.id
    WHERE dl.farmer_id = p_farmer_id
      AND dl.embedding IS NOT NULL
      AND (1 - (dl.embedding <=> query_embedding)) > match_threshold
    ORDER BY dl.embedding <=> query_embedding
    LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION match_schemes(
    query_embedding VECTOR(768),
    match_count INT
) RETURNS TABLE (
    id UUID, title TEXT, description TEXT, scheme_type TEXT,
    provider TEXT, benefit_amount TEXT, similarity FLOAT
) LANGUAGE sql STABLE AS $$
    SELECT s.id, s.title, s.description, s.scheme_type,
           s.provider, s.benefit_amount,
           (1 - (s.embedding <=> query_embedding))::FLOAT as similarity
    FROM schemes s
    WHERE s.is_active = true
      AND s.embedding IS NOT NULL
    ORDER BY s.embedding <=> query_embedding
    LIMIT match_count;
$$;

-- ===================================================
-- 11. INDEXES
-- ===================================================
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_farms_farmer ON public.farms(farmer_id);
CREATE INDEX IF NOT EXISTS idx_plots_farm ON public.plots(farm_id);
CREATE INDEX IF NOT EXISTS idx_plots_farmer ON public.plots(farmer_id);
CREATE INDEX IF NOT EXISTS idx_daily_logs_farmer ON public.daily_logs(farmer_id);
CREATE INDEX IF NOT EXISTS idx_daily_logs_plot ON public.daily_logs(plot_id);
CREATE INDEX IF NOT EXISTS idx_daily_logs_date ON public.daily_logs(log_date);
CREATE INDEX IF NOT EXISTS idx_livestock_farmer ON public.livestock(farmer_id);
CREATE INDEX IF NOT EXISTS idx_inventory_farmer ON public.inventory(farmer_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_farmer ON public.chat_sessions(farmer_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON public.chat_messages(session_id);

-- ===================================================
-- 12. INITIAL SEED SCHEMES
-- ===================================================
INSERT INTO public.schemes (title, description, scheme_type, category, provider, benefit_amount, application_url)
VALUES
    ('PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)', 'Direct income support of ₹6,000 per year to eligible farmer families across India, payable in three equal installments of ₹2,000.', 'Central Scheme', 'Income Support', 'Ministry of Agriculture', '₹6,000 / year', 'https://pmkisan.gov.in')
ON CONFLICT DO NOTHING;

INSERT INTO public.schemes (title, description, scheme_type, category, provider, benefit_amount, application_url)
VALUES
    ('PMFBY (Pradhan Mantri Fasal Bima Yojana)', 'Comprehensive crop insurance against non-preventable natural risks from pre-sowing to post-harvest stages at minimal premium rates (1.5% to 2%).', 'Central Scheme', 'Crop Insurance', 'Ministry of Agriculture', 'Full crop loss compensation', 'https://pmfby.gov.in')
ON CONFLICT DO NOTHING;

INSERT INTO public.schemes (title, description, scheme_type, category, provider, benefit_amount, application_url)
VALUES
    ('Kisan Credit Card (KCC)', 'Provides timely credit to farmers for crop cultivation, post-harvest expenses, produce marketing, and maintenance of farm assets at concessional interest rates (as low as 4%).', 'Central Scheme', 'Credit & Loans', 'NABARD / Commercial Banks', 'Up to ₹3,00,000 at 4% interest', 'https://www.myscheme.gov.in/schemes/kcc')
ON CONFLICT DO NOTHING;
