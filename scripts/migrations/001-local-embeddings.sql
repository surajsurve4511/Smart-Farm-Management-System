BEGIN;
ALTER TABLE public.daily_logs ADD COLUMN IF NOT EXISTS local_embedding vector(768), ADD COLUMN IF NOT EXISTS local_embedding_model TEXT;
ALTER TABLE public.schemes ADD COLUMN IF NOT EXISTS local_embedding vector(768), ADD COLUMN IF NOT EXISTS local_embedding_model TEXT;
CREATE OR REPLACE FUNCTION match_local_daily_logs(
    query_embedding VECTOR(768),
    match_threshold FLOAT,
    match_count INT,
    p_farmer_id UUID,
    p_model TEXT
) RETURNS TABLE (
    id UUID, plot_name TEXT, notes TEXT, ai_analysis TEXT,
    log_date DATE, similarity FLOAT
) LANGUAGE sql STABLE AS $$
    SELECT dl.id, COALESCE(p.name, 'Unknown Plot') as plot_name, dl.notes, dl.ai_analysis,
           dl.log_date, (1 - (dl.local_embedding <=> query_embedding))::FLOAT as similarity
    FROM daily_logs dl
    LEFT JOIN plots p ON dl.plot_id = p.id
    WHERE dl.farmer_id = p_farmer_id
      AND dl.local_embedding IS NOT NULL AND dl.local_embedding_model = p_model
      AND (1 - (dl.local_embedding <=> query_embedding)) > match_threshold
    ORDER BY dl.local_embedding <=> query_embedding
    LIMIT match_count;
$$;

CREATE OR REPLACE FUNCTION match_local_schemes(
    query_embedding VECTOR(768),
    match_count INT,
    p_model TEXT
) RETURNS TABLE (
    id UUID, title TEXT, description TEXT, scheme_type TEXT,
    provider TEXT, benefit_amount TEXT, similarity FLOAT
) LANGUAGE sql STABLE AS $$
    SELECT s.id, s.title, s.description, s.scheme_type,
           s.provider, s.benefit_amount,
           (1 - (s.local_embedding <=> query_embedding))::FLOAT as similarity
    FROM schemes s
    WHERE s.is_active = true
      AND s.local_embedding IS NOT NULL AND s.local_embedding_model = p_model
    ORDER BY s.local_embedding <=> query_embedding
    LIMIT match_count;
$$;


COMMIT;
