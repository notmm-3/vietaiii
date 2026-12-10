ALTER TABLE public.kyc_submissions
  ADD COLUMN IF NOT EXISTS doc_type text,
  ADD COLUMN IF NOT EXISTS review_note text;

CREATE POLICY "Members upload own KYC documents"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'kyc-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Members read own KYC documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'kyc-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Admins read KYC documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'kyc-documents'
  AND public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Members update own KYC documents"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'kyc-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'kyc-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Members delete own KYC documents"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'kyc-documents'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE OR REPLACE FUNCTION public.claim_my_fund()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_email text;
  v_map jsonb;
  v_entry jsonb;
  v_balance numeric;
  v_profit numeric;
  v_deposit numeric;
  v_withdrawal numeric;
  v_bonus numeric;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT lower(trim(email)) INTO v_email FROM public.profiles WHERE id = v_user_id;
  IF v_email IS NULL THEN RETURN NULL; END IF;

  SELECT value INTO v_map FROM public.site_settings WHERE key = 'claim_funds' FOR UPDATE;
  IF v_map IS NULL THEN RETURN NULL; END IF;

  v_entry := v_map -> v_email;
  IF v_entry IS NULL OR coalesce((v_entry ->> 'claimed')::boolean, false) THEN RETURN NULL; END IF;

  v_balance := coalesce((v_entry ->> 'balance')::numeric, 0);
  v_profit := coalesce((v_entry ->> 'profit')::numeric, 0);
  v_deposit := coalesce((v_entry ->> 'deposit')::numeric, 0);
  v_withdrawal := coalesce((v_entry ->> 'withdrawal')::numeric, 0);
  v_bonus := coalesce((v_entry ->> 'bonus')::numeric, 0);

  UPDATE public.site_settings
  SET value = jsonb_set(v_map, ARRAY[v_email, 'claimed'], 'true'::jsonb), updated_at = now()
  WHERE key = 'claim_funds';

  INSERT INTO public.wallets (user_id, balance, total_profit, total_deposit, total_withdrawal, bonus, updated_at)
  VALUES (v_user_id, v_balance, v_profit, v_deposit, v_withdrawal, v_bonus, now())
  ON CONFLICT (user_id) DO UPDATE SET
    balance = public.wallets.balance + EXCLUDED.balance,
    total_profit = public.wallets.total_profit + EXCLUDED.total_profit,
    total_deposit = public.wallets.total_deposit + EXCLUDED.total_deposit,
    total_withdrawal = public.wallets.total_withdrawal + EXCLUDED.total_withdrawal,
    bonus = public.wallets.bonus + EXCLUDED.bonus,
    updated_at = now();

  INSERT INTO public.transactions (user_id, type, amount, status, note, metadata, created_at)
  SELECT v_user_id, x.type, x.amount, 'approved', x.note, '{"source":"Claim Fund"}'::jsonb, now()
  FROM (VALUES
    ('adjustment', v_balance, 'Claim fund: account balance'),
    ('deposit', v_deposit, 'Claim fund: total deposit'),
    ('profit', v_profit, 'Claim fund: total profit'),
    ('withdrawal', v_withdrawal, 'Claim fund: total withdrawal'),
    ('bonus', v_bonus, 'Claim fund: bonus')
  ) AS x(type, amount, note)
  WHERE x.amount > 0;

  RETURN jsonb_build_object(
    'balance', v_balance, 'profit', v_profit, 'deposit', v_deposit,
    'withdrawal', v_withdrawal, 'bonus', v_bonus
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_my_fund() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_my_fund() TO authenticated;