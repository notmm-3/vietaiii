CREATE TABLE public.account_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  detail text NOT NULL DEFAULT '',
  device text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.account_activity TO authenticated;
GRANT ALL ON public.account_activity TO service_role;
ALTER TABLE public.account_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own activity read" ON public.account_activity FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "own activity insert" ON public.account_activity FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE INDEX account_activity_user_idx ON public.account_activity(user_id, created_at DESC);