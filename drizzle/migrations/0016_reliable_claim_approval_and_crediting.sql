CREATE OR REPLACE FUNCTION public.apply_configured_claim(_email text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
 v_email text := lower(trim(_email)); v_user uuid; v_map jsonb; v_entry jsonb;
 v_balance numeric; v_profit numeric; v_deposit numeric; v_withdrawal numeric; v_bonus numeric;
 v_claimed boolean; v_date timestamptz;
BEGIN
 SELECT value INTO v_map FROM public.site_settings WHERE key='claim_funds' FOR UPDATE;
 v_entry := v_map -> v_email;
 IF v_entry IS NULL THEN RETURN NULL; END IF;
 SELECT p.id INTO v_user FROM public.profiles p JOIN auth.users u ON u.id=p.id
 WHERE lower(trim(p.email))=v_email AND u.email_confirmed_at IS NOT NULL AND p.deleted_at IS NULL AND NOT coalesce(p.is_suspended,false);
 IF v_user IS NULL THEN RETURN NULL; END IF;
 v_claimed := coalesce((v_entry->>'claimed')::boolean,false) OR EXISTS(SELECT 1 FROM public.transactions WHERE user_id=v_user AND metadata->>'source'='Claim Fund');
 v_balance := coalesce((v_entry->>'balance')::numeric,0);
 v_profit := coalesce((v_entry->>'profit')::numeric,0);
 v_deposit := coalesce((v_entry->>'deposit')::numeric,0);
 v_withdrawal := coalesce((v_entry->>'withdrawal')::numeric,0);
 v_bonus := coalesce((v_entry->>'bonus')::numeric,0);
 IF NOT v_claimed THEN
  INSERT INTO public.wallets(user_id,balance,total_profit,total_deposit,total_withdrawal,bonus,updated_at)
  VALUES(v_user,v_balance,v_profit,v_deposit,v_withdrawal,v_bonus,clock_timestamp())
  ON CONFLICT(user_id) DO UPDATE SET
   balance=coalesce(public.wallets.balance,0)+EXCLUDED.balance,
   total_profit=coalesce(public.wallets.total_profit,0)+EXCLUDED.total_profit,
   total_deposit=coalesce(public.wallets.total_deposit,0)+EXCLUDED.total_deposit,
   total_withdrawal=coalesce(public.wallets.total_withdrawal,0)+EXCLUDED.total_withdrawal,
   bonus=coalesce(public.wallets.bonus,0)+EXCLUDED.bonus,updated_at=clock_timestamp();
 END IF;
 v_date := CASE WHEN v_claimed THEN coalesce((v_entry->>'createdAt')::timestamptz,now()) ELSE now() END;
 INSERT INTO public.transactions(user_id,client_key,type,amount,status,note,metadata,created_at)
 SELECT v_user,'claim:'||v_email||':'||x.type,x.type,x.amount,'approved','Diversified bal',jsonb_build_object('source','Claim Fund','statementOnly',v_claimed),v_date
 FROM (VALUES ('adjustment',v_balance),('profit',v_profit),('deposit',v_deposit),('withdrawal',v_withdrawal),('bonus',v_bonus)) x(type,amount)
 WHERE x.amount>0 AND NOT EXISTS(SELECT 1 FROM public.transactions t WHERE t.user_id=v_user AND t.metadata->>'source'='Claim Fund' AND t.type=x.type)
 ON CONFLICT(user_id,client_key) DO NOTHING;
 UPDATE public.site_settings SET value=jsonb_set(v_map,ARRAY[v_email,'claimed'],'true'::jsonb),updated_at=clock_timestamp() WHERE key='claim_funds' AND NOT coalesce((v_entry->>'claimed')::boolean,false);
 IF v_claimed THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('balance',v_balance,'profit',v_profit,'deposit',v_deposit,'withdrawal',v_withdrawal,'bonus',v_bonus);
END; $$;
REVOKE ALL ON FUNCTION public.apply_configured_claim(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.apply_configured_claim(text) TO service_role;
CREATE OR REPLACE FUNCTION public.claim_my_fund()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_email text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT email INTO v_email FROM public.profiles WHERE id=auth.uid();
 IF v_email IS NULL THEN RETURN NULL; END IF;
 RETURN public.apply_configured_claim(v_email);
END; $$;
REVOKE ALL ON FUNCTION public.claim_my_fund() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_my_fund() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.admin_approve_claim_fund(_email text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_email text:=lower(trim(_email)); v_map jsonb; v_credit jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 SELECT value INTO v_map FROM public.site_settings WHERE key='claim_funds' FOR UPDATE;
 IF v_map->v_email IS NULL THEN RAISE EXCEPTION 'Claim entry not found'; END IF;
 UPDATE public.site_settings SET value=jsonb_set(v_map,ARRAY[v_email,'approved'],'true'::jsonb),updated_at=clock_timestamp() WHERE key='claim_funds';
 v_credit:=public.apply_configured_claim(v_email);
 RETURN jsonb_build_object('credited',v_credit IS NOT NULL,'claimed',coalesce((SELECT (value->v_email->>'claimed')::boolean FROM public.site_settings WHERE key='claim_funds'),false));
END; $$;
REVOKE ALL ON FUNCTION public.admin_approve_claim_fund(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_approve_claim_fund(text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.admin_save_claim_fund(_email text,_entry jsonb,_delete boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_email text:=lower(trim(_email)); v_map jsonb; v_existing jsonb;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
 INSERT INTO public.site_settings(key,value) VALUES('claim_funds','{}') ON CONFLICT(key) DO NOTHING;
 SELECT value INTO v_map FROM public.site_settings WHERE key='claim_funds' FOR UPDATE;
 v_existing:=v_map->v_email;
 IF _delete THEN v_map:=v_map-v_email;
 ELSE
  IF coalesce((v_existing->>'claimed')::boolean,false) THEN RAISE EXCEPTION 'Already credited claim funds cannot be edited'; END IF;
  v_map:=jsonb_set(v_map,ARRAY[v_email],_entry||jsonb_build_object('email',v_email,'claimed',false,'approved',coalesce((v_existing->>'approved')::boolean,false),'createdAt',coalesce(v_existing->>'createdAt',now()::text)));
 END IF;
 UPDATE public.site_settings SET value=v_map,updated_at=clock_timestamp() WHERE key='claim_funds';
END; $$;
REVOKE ALL ON FUNCTION public.admin_save_claim_fund(text,jsonb,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_save_claim_fund(text,jsonb,boolean) TO authenticated,service_role;