ALTER TABLE public.payment_pages ADD COLUMN address_id text;
CREATE POLICY payment_document_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='payment-documents' AND (storage.foldername(name))[1]=auth.uid()::text AND (public.has_role(auth.uid(),'admin') OR EXISTS(SELECT 1 FROM public.agent_accounts a WHERE a.user_id=auth.uid() AND a.enabled AND a.permissions->>'payments'='true')));
CREATE POLICY payment_document_admin_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='payment-documents' AND public.has_role(auth.uid(),'admin'));
CREATE UNIQUE INDEX payment_submission_reference_unique ON public.payment_page_submissions(page_token,payer_email,reference);
CREATE OR REPLACE FUNCTION public.settle_pending_transaction(_id uuid,_approve boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE _tx public.transactions; _fee numeric:=0; BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
 SELECT * INTO _tx FROM public.transactions WHERE id=_id FOR UPDATE;
 IF _tx.id IS NULL OR _tx.status<>'pending' THEN RETURN jsonb_build_object('ok',false,'error','Transaction is not pending'); END IF;
 IF _tx.type NOT IN ('deposit','withdrawal') OR coalesce(_tx.note,'') LIKE 'Deposit address generated%' THEN RAISE EXCEPTION 'This is not a payable request'; END IF;
 PERFORM 1 FROM public.wallets WHERE user_id=_tx.user_id FOR UPDATE;
 IF _approve AND _tx.type='deposit' THEN _fee:=least(_tx.amount,coalesce((_tx.metadata->>'fee')::numeric,0)); UPDATE public.wallets SET balance=coalesce(balance,0)+_tx.amount-_fee,total_deposit=coalesce(total_deposit,0)+_tx.amount,updated_at=now() WHERE user_id=_tx.user_id;
 ELSIF _approve AND _tx.type='withdrawal' THEN UPDATE public.wallets SET total_withdrawal=coalesce(total_withdrawal,0)+_tx.amount,updated_at=now() WHERE user_id=_tx.user_id;
 ELSIF NOT _approve AND _tx.type='withdrawal' THEN UPDATE public.wallets SET balance=coalesce(balance,0)+_tx.amount,updated_at=now() WHERE user_id=_tx.user_id; END IF;
 UPDATE public.transactions SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END WHERE id=_id;
 RETURN jsonb_build_object('ok',true,'error',''); END $$;
REVOKE ALL ON FUNCTION public.settle_pending_transaction(uuid,boolean) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.settle_pending_transaction(uuid,boolean) TO authenticated;