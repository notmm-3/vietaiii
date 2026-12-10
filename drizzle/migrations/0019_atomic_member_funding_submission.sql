CREATE OR REPLACE FUNCTION public.submit_member_funding(_items jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _user uuid := auth.uid(); _item jsonb; _existing public.transactions; _balance numeric; _amount numeric; _kind text; _key text; _fee numeric; _id uuid; _ids jsonb := '[]'::jsonb;
BEGIN
 IF _user IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF jsonb_typeof(_items) <> 'array' OR jsonb_array_length(_items) > 50 THEN RAISE EXCEPTION 'Invalid funding requests'; END IF;
 SELECT balance INTO _balance FROM public.wallets WHERE user_id = _user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Account wallet unavailable'; END IF;
 FOR _item IN SELECT value FROM jsonb_array_elements(_items) LOOP
  _kind := _item->>'type'; _key := _item->>'clientKey'; _amount := (_item->>'amount')::numeric; _fee := coalesce((_item->>'fee')::numeric, 0);
  IF _kind NOT IN ('deposit','withdrawal') OR coalesce(_item->>'status','') <> 'pending' OR coalesce(length(_key),0) NOT BETWEEN 1 AND 100 OR _amount IS NULL OR _amount <= 0 OR _amount = 'NaN'::numeric OR _amount > 1000000000 OR _fee < 0 OR _fee > _amount THEN RAISE EXCEPTION 'Invalid funding request'; END IF;
  SELECT * INTO _existing FROM public.transactions WHERE user_id = _user AND client_key = _key;
  IF FOUND THEN
   IF _existing.type <> _kind OR _existing.amount <> _amount THEN RAISE EXCEPTION 'Request reference already used'; END IF;
   _ids := _ids || jsonb_build_array(_existing.id); CONTINUE;
  END IF;
  IF _kind = 'withdrawal' THEN
   IF EXISTS(SELECT 1 FROM public.account_restrictions WHERE user_id = _user AND NOT withdrawals_enabled) THEN RAISE EXCEPTION 'Withdrawal currently unavailable'; END IF;
   IF _balance < _amount THEN RAISE EXCEPTION 'Insufficient balance'; END IF;
   _balance := _balance - _amount;
   UPDATE public.wallets SET balance = _balance, updated_at = now() WHERE user_id = _user;
  END IF;
  INSERT INTO public.transactions(user_id, client_key, type, amount, status, note, metadata, created_at)
  VALUES(_user, _key, _kind, _amount, 'pending', _item->>'note', jsonb_build_object('source',_item->>'source','method',_item->>'method','details',_item->>'details','fee',_fee), coalesce((_item->>'createdAt')::timestamptz,now())) RETURNING id INTO _id;
  _ids := _ids || jsonb_build_array(_id);
 END LOOP;
 RETURN jsonb_build_object('ok',true,'ids',_ids);
END $$;
REVOKE ALL ON FUNCTION public.submit_member_funding(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_member_funding(jsonb) TO authenticated, service_role;