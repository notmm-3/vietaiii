CREATE TABLE public.mining_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  plan_id TEXT NOT NULL,
  units NUMERIC NOT NULL DEFAULT 1,
  invested NUMERIC NOT NULL DEFAULT 0,
  mined NUMERIC NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mining_contracts TO authenticated;
GRANT ALL ON public.mining_contracts TO service_role;
ALTER TABLE public.mining_contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own mining contracts" ON public.mining_contracts FOR SELECT TO authenticated USING (user_id = auth.uid());