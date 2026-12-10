CREATE TABLE public.service_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  kind TEXT NOT NULL,
  ref_id TEXT NOT NULL,
  units NUMERIC NOT NULL DEFAULT 1,
  invested NUMERIC NOT NULL DEFAULT 0,
  progress NUMERIC NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_connections TO authenticated;
GRANT ALL ON public.service_connections TO service_role;
ALTER TABLE public.service_connections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own service connections" ON public.service_connections FOR SELECT TO authenticated USING (user_id = auth.uid());
COMMENT ON TABLE public.bot_activations IS 'DEPRECATED: replaced by public.service_connections';
COMMENT ON TABLE public.copy_positions IS 'DEPRECATED: replaced by public.service_connections';