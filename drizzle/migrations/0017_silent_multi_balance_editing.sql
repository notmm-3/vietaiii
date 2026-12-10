ALTER TABLE public.wallets ADD COLUMN IF NOT EXISTS profit_adjustment numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS withdrawal_adjustment numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS bonus_adjustment numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS referral_adjustment numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS crypto_version integer NOT NULL DEFAULT 0;
CREATE OR REPLACE FUNCTION public.account_balance_base(_user uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object(
 'profit',greatest(coalesce(w.total_profit,0),
 coalesce((SELECT sum(greatest(amount,0)) FROM public.transactions WHERE user_id=_user AND type='profit' AND status='approved'),0)+
 coalesce((SELECT sum(greatest(pnl,0)) FROM public.trades WHERE user_id=_user AND status='win'),0)+
 coalesce((SELECT sum(CASE WHEN kind='copy' THEN greatest(progress-invested,0) ELSE greatest(progress,0) END) FROM public.service_connections WHERE user_id=_user AND kind IN ('bot','copy','mining')),0)),
 'withdrawal',greatest(coalesce(w.total_withdrawal,0),coalesce((SELECT sum(abs(amount)) FROM public.transactions WHERE user_id=_user AND type='withdrawal' AND status<>'rejected'),0)),
 'bonus',greatest(coalesce(w.bonus,0),coalesce((SELECT sum(greatest(amount,0)) FROM public.transactions WHERE user_id=_user AND type='bonus' AND status='approved'),0)),
 'referral',coalesce((SELECT sum(coalesce(commission_earned,0)) FROM public.referrals WHERE referrer_id=_user),0))
 FROM public.wallets w WHERE w.user_id=_user;
$$;
REVOKE ALL ON FUNCTION public.account_balance_base(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.account_balance_base(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.admin_balance_summary(_user uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE w public.wallets; b jsonb; c jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 SELECT * INTO w FROM public.wallets WHERE user_id=_user;
 IF w.user_id IS NULL THEN RAISE EXCEPTION 'Account not found'; END IF;
 b:=public.account_balance_base(_user);
 SELECT value->_user::text INTO c FROM public.site_settings WHERE key='crypto_balances';
 RETURN jsonb_build_object('balance',coalesce(w.balance,0),'profit',greatest(0,(b->>'profit')::numeric-w.profit_cashed_out+w.profit_adjustment),'withdrawal',greatest(0,(b->>'withdrawal')::numeric+w.withdrawal_adjustment),'bonus',greatest(0,(b->>'bonus')::numeric+w.bonus_adjustment),'referral',greatest(0,(b->>'referral')::numeric+w.referral_adjustment),'crypto',coalesce(c,'{}'::jsonb));
END; $$;
REVOKE ALL ON FUNCTION public.admin_balance_summary(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_balance_summary(uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.admin_set_account_balance(_user uuid,_target text,_amount numeric,_coin text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE w public.wallets; b jsonb; c jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 IF _amount<0 OR _amount>1000000000000 OR _amount IS NULL OR _amount='NaN'::numeric THEN RAISE EXCEPTION 'Invalid amount'; END IF;
 SELECT * INTO w FROM public.wallets WHERE user_id=_user FOR UPDATE;
 IF w.user_id IS NULL THEN RAISE EXCEPTION 'Account not found'; END IF;
 b:=public.account_balance_base(_user);
 IF _target='balance' THEN UPDATE public.wallets SET balance=_amount WHERE user_id=_user;
 ELSIF _target='profit' THEN UPDATE public.wallets SET profit_adjustment=_amount-(b->>'profit')::numeric+w.profit_cashed_out WHERE user_id=_user;
 ELSIF _target='withdrawal' THEN UPDATE public.wallets SET withdrawal_adjustment=_amount-(b->>'withdrawal')::numeric WHERE user_id=_user;
 ELSIF _target='bonus' THEN UPDATE public.wallets SET bonus_adjustment=_amount-(b->>'bonus')::numeric WHERE user_id=_user;
 ELSIF _target='referral' THEN UPDATE public.wallets SET referral_adjustment=_amount-(b->>'referral')::numeric WHERE user_id=_user;
 ELSIF _target='crypto' THEN
  IF _coin IS NULL OR _coin !~ '^[A-Z0-9]{2,12}$' THEN RAISE EXCEPTION 'Invalid token'; END IF;
  INSERT INTO public.site_settings(key,value) VALUES('crypto_balances','{}'::jsonb) ON CONFLICT(key) DO NOTHING;
  SELECT value INTO c FROM public.site_settings WHERE key='crypto_balances' FOR UPDATE;
  c:=jsonb_set(c,ARRAY[_user::text],coalesce(c->_user::text,'{}'::jsonb)||jsonb_build_object(_coin,_amount));
  UPDATE public.site_settings SET value=c,updated_at=clock_timestamp() WHERE key='crypto_balances';
  UPDATE public.wallets SET crypto_version=crypto_version+1 WHERE user_id=_user;
 ELSE RAISE EXCEPTION 'Invalid balance'; END IF;
 UPDATE public.wallets SET updated_at=clock_timestamp() WHERE user_id=_user;
END; $$;
REVOKE ALL ON FUNCTION public.admin_set_account_balance(uuid,text,numeric,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_set_account_balance(uuid,text,numeric,text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.save_crypto_balance_snapshot(_user uuid,_expected integer,_balances jsonb,_txs jsonb DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v integer; c jsonb; ts jsonb;
BEGIN
 IF auth.uid() IS NULL OR (auth.uid()<>_user AND NOT public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF jsonb_typeof(_balances)<>'object' THEN RAISE EXCEPTION 'Invalid balances'; END IF;
 SELECT crypto_version INTO v FROM public.wallets WHERE user_id=_user FOR UPDATE;
 IF v IS DISTINCT FROM _expected THEN RETURN NULL; END IF;
 INSERT INTO public.site_settings(key,value) VALUES('crypto_balances','{}'::jsonb) ON CONFLICT(key) DO NOTHING;
 SELECT value INTO c FROM public.site_settings WHERE key='crypto_balances' FOR UPDATE;
 UPDATE public.site_settings SET value=jsonb_set(c,ARRAY[_user::text],_balances),updated_at=clock_timestamp() WHERE key='crypto_balances';
 IF _txs IS NOT NULL THEN
  IF jsonb_typeof(_txs)<>'array' OR EXISTS(SELECT 1 FROM jsonb_array_elements(_txs) t WHERE t->>'userId' IS DISTINCT FROM _user::text) THEN RAISE EXCEPTION 'Invalid transaction owner'; END IF;
  INSERT INTO public.site_settings(key,value) VALUES('crypto_txs','[]'::jsonb) ON CONFLICT(key) DO NOTHING;
  SELECT value INTO ts FROM public.site_settings WHERE key='crypto_txs' FOR UPDATE;
  UPDATE public.site_settings SET value=_txs||coalesce((SELECT jsonb_agg(t) FROM jsonb_array_elements(ts) t WHERE t->>'userId'<>_user::text),'[]'::jsonb),updated_at=clock_timestamp() WHERE key='crypto_txs';
 END IF;
 UPDATE public.wallets SET crypto_version=v+1 WHERE user_id=_user;
 RETURN v+1;
END; $$;
REVOKE ALL ON FUNCTION public.save_crypto_balance_snapshot(uuid,integer,jsonb,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_crypto_balance_snapshot(uuid,integer,jsonb,jsonb) TO authenticated,service_role;