-- Set an explicit search path on the pgvector retrieval functions.
ALTER FUNCTION public.match_daily_logs(vector, double precision, integer, uuid)
  SET search_path = pg_catalog, public, extensions;

ALTER FUNCTION public.match_schemes(vector, integer)
  SET search_path = pg_catalog, public, extensions;

ALTER FUNCTION public.match_local_daily_logs(vector, double precision, integer, uuid, text)
  SET search_path = pg_catalog, public, extensions;

ALTER FUNCTION public.match_local_schemes(vector, integer, text)
  SET search_path = pg_catalog, public, extensions;
