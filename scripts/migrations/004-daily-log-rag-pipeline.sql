ALTER TABLE public.daily_logs
  ADD COLUMN IF NOT EXISTS pipeline_status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS local_embedding vector(768),
  ADD COLUMN IF NOT EXISTS local_embedding_model TEXT,
  ADD COLUMN IF NOT EXISTS image_descriptions TEXT[] NOT NULL DEFAULT '{}';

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

CREATE INDEX IF NOT EXISTS idx_daily_log_images_log ON public.daily_log_images(log_id);
CREATE INDEX IF NOT EXISTS idx_daily_log_events_owner_log ON public.daily_log_pipeline_events(farmer_id, log_id, id);
