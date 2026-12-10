CREATE OR REPLACE FUNCTION public.ring_account_updates()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE ids text[]; uid text;
BEGIN
 IF TG_OP='INSERT' THEN
  SELECT array_agg(DISTINCT pg_catalog.to_jsonb(r)->>TG_ARGV[0]) INTO ids FROM new_rows r;
 ELSIF TG_OP='DELETE' THEN
  SELECT array_agg(DISTINCT pg_catalog.to_jsonb(r)->>TG_ARGV[0]) INTO ids FROM old_rows r;
 ELSE
  SELECT array_agg(DISTINCT v.uid) INTO ids FROM (
   SELECT pg_catalog.to_jsonb(n)->>TG_ARGV[0] uid FROM new_rows n WHERE NOT EXISTS(SELECT 1 FROM old_rows o WHERE pg_catalog.to_jsonb(o)=pg_catalog.to_jsonb(n))
   UNION SELECT pg_catalog.to_jsonb(o)->>TG_ARGV[0] FROM old_rows o WHERE NOT EXISTS(SELECT 1 FROM new_rows n WHERE pg_catalog.to_jsonb(n)=pg_catalog.to_jsonb(o))
  ) v;
 END IF;
 IF ids IS NULL THEN RETURN NULL; END IF;
 FOREACH uid IN ARRAY ids LOOP
  IF uid IS NOT NULL THEN PERFORM realtime.send('{}'::jsonb,'changed','account:'||uid,true); END IF;
 END LOOP;
 PERFORM realtime.send('{}'::jsonb,'changed','account:admins',true);
 RETURN NULL;
END; $$;
REVOKE ALL ON FUNCTION public.ring_account_updates() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER wallets_live_insert AFTER INSERT ON public.wallets REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_account_updates('user_id');
CREATE TRIGGER wallets_live_update AFTER UPDATE ON public.wallets REFERENCING NEW TABLE AS new_rows OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_account_updates('user_id');
CREATE TRIGGER profiles_live_update AFTER UPDATE ON public.profiles REFERENCING NEW TABLE AS new_rows OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_account_updates('id');
CREATE TRIGGER transactions_live_insert AFTER INSERT ON public.transactions REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_account_updates('user_id');
CREATE TRIGGER transactions_live_update AFTER UPDATE ON public.transactions REFERENCING NEW TABLE AS new_rows OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_account_updates('user_id');
CREATE TRIGGER transactions_live_delete AFTER DELETE ON public.transactions REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT EXECUTE FUNCTION public.ring_account_updates('user_id');
CREATE POLICY "Private account update topics" ON realtime.messages FOR SELECT TO authenticated
USING ((SELECT realtime.topic())='account:'||(SELECT auth.uid())::text OR ((SELECT realtime.topic())='account:admins' AND (SELECT public.has_role((SELECT auth.uid()),'admin'))));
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
  UPDATE public.site_settings SET value=_txs||coalesce((SELECT jsonb_agg(t) FROM jsonb_array_elements(ts) t WHERE NOT EXISTS(SELECT 1 FROM jsonb_array_elements(_txs) n WHERE n->>'id'=t->>'id')),'[]'::jsonb),updated_at=clock_timestamp() WHERE key='crypto_txs';
 END IF;
 UPDATE public.wallets SET crypto_version=v+1 WHERE user_id=_user;
 RETURN v+1;
END; $$;
REVOKE ALL ON FUNCTION public.save_crypto_balance_snapshot(uuid,integer,jsonb,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_crypto_balance_snapshot(uuid,integer,jsonb,jsonb) TO authenticated,service_role;