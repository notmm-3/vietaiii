CREATE OR REPLACE FUNCTION public.transfer_account_funds(_email text,_amount numeric,_request uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE _sender uuid:=auth.uid(); _recipient uuid; _balance numeric; _fee numeric; _fees jsonb; _existing public.transactions; BEGIN
 IF _sender IS NULL OR _amount<=0 OR _amount>1000000000 THEN RAISE EXCEPTION 'Invalid transfer'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_request::text,0));
 SELECT * INTO _existing FROM public.transactions WHERE user_id=_sender AND client_key=_request::text;
 IF _existing.id IS NOT NULL THEN RETURN jsonb_build_object('ok',true,'fee',coalesce((_existing.metadata->>'fee')::numeric,0),'duplicate',true); END IF;
 SELECT id INTO _recipient FROM public.profiles WHERE lower(email)=lower(trim(_email)) AND NOT coalesce(is_suspended,false);
 IF _recipient IS NULL OR _recipient=_sender OR EXISTS(SELECT 1 FROM public.profiles WHERE id=_sender AND coalesce(is_suspended,false)) THEN RAISE EXCEPTION 'Recipient unavailable'; END IF;
 SELECT value INTO _fees FROM public.site_settings WHERE key='transfer_fees';
 _fee:=round(_amount*coalesce((_fees->>'pct')::numeric,1.5)/100+coalesce((_fees->>'flat')::numeric,2),2);
 PERFORM 1 FROM public.wallets WHERE user_id IN (_sender,_recipient) ORDER BY user_id FOR UPDATE;
 SELECT balance INTO _balance FROM public.wallets WHERE user_id=_sender;
 IF _balance IS NULL OR _balance<_amount+_fee THEN RAISE EXCEPTION 'Insufficient balance'; END IF;
 INSERT INTO public.wallets(user_id) VALUES(_recipient) ON CONFLICT(user_id) DO NOTHING;
 UPDATE public.wallets SET balance=balance-_amount-_fee,updated_at=now() WHERE user_id=_sender;
 UPDATE public.wallets SET balance=coalesce(balance,0)+_amount,updated_at=now() WHERE user_id=_recipient;
 INSERT INTO public.transactions(user_id,type,amount,status,note,metadata,client_key) VALUES(_sender,'transfer',-_amount-_fee,'approved','Transfer to '||lower(trim(_email)),jsonb_build_object('fee',_fee,'source','Internal Transfer','recipientAmount',_amount),_request::text),(_recipient,'transfer',_amount,'approved','Internal transfer received',jsonb_build_object('source','Internal Transfer'),_request::text);
 RETURN jsonb_build_object('ok',true,'fee',_fee,'duplicate',false); END $$;
REVOKE ALL ON FUNCTION public.transfer_account_funds(text,numeric,uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.transfer_account_funds(text,numeric,uuid) TO authenticated;