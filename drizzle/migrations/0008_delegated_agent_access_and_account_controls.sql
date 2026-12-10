ALTER TABLE public.transactions ADD COLUMN client_key text;
CREATE UNIQUE INDEX transactions_client_key_unique ON public.transactions(user_id, client_key);
CREATE TABLE public.agent_accounts (user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, enabled boolean NOT NULL DEFAULT false, permissions jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.agent_accounts TO authenticated; GRANT ALL ON public.agent_accounts TO service_role;
ALTER TABLE public.agent_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY agent_read_self ON public.agent_accounts FOR SELECT TO authenticated USING (user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE TABLE public.agent_assignments (user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, agent_id uuid NOT NULL REFERENCES public.agent_accounts(user_id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.agent_assignments TO authenticated; GRANT ALL ON public.agent_assignments TO service_role;
ALTER TABLE public.agent_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY assignment_read ON public.agent_assignments FOR SELECT TO authenticated USING (agent_id=auth.uid() OR user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE TABLE public.account_signup_links (token uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL CHECK(kind IN ('agent','claim')), agent_id uuid REFERENCES public.agent_accounts(user_id) ON DELETE CASCADE, email text, enabled boolean NOT NULL DEFAULT true, expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days', created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.account_signup_links TO service_role;
ALTER TABLE public.account_signup_links ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.agent_activity (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), agent_id uuid NOT NULL, user_id uuid, action text NOT NULL, detail jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.agent_activity TO authenticated; GRANT ALL ON public.agent_activity TO service_role;
ALTER TABLE public.agent_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY agent_activity_admin_read ON public.agent_activity FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE TABLE public.account_restrictions (user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, withdrawals_enabled boolean NOT NULL DEFAULT true, cashout_enabled boolean NOT NULL DEFAULT true, withdrawal_reason text NOT NULL DEFAULT '', cashout_reason text NOT NULL DEFAULT '', updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.account_restrictions TO authenticated; GRANT ALL ON public.account_restrictions TO service_role;
ALTER TABLE public.account_restrictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY restriction_read ON public.account_restrictions FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE TABLE public.account_notice_templates (kind text PRIMARY KEY, title text NOT NULL, message text NOT NULL, enabled boolean NOT NULL DEFAULT true, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.account_notice_templates TO authenticated; GRANT ALL ON public.account_notice_templates TO service_role;
ALTER TABLE public.account_notice_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY notice_admin_read ON public.account_notice_templates FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE TABLE public.payment_pages (token uuid PRIMARY KEY DEFAULT gen_random_uuid(), created_by uuid NOT NULL, user_id uuid, title text NOT NULL, description text NOT NULL DEFAULT '', amount numeric NOT NULL CHECK(amount>0), method_id text NOT NULL, enabled boolean NOT NULL DEFAULT true, documents jsonb NOT NULL DEFAULT '[]', created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.payment_pages TO service_role;
ALTER TABLE public.payment_pages ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.payment_page_submissions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), page_token uuid NOT NULL REFERENCES public.payment_pages(token), receipt_key uuid NOT NULL UNIQUE, payer_name text NOT NULL, payer_email text NOT NULL, reference text NOT NULL, status text NOT NULL DEFAULT 'pending', created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.payment_page_submissions TO service_role;
ALTER TABLE public.payment_page_submissions ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.agent_can(_agent uuid,_user uuid,_permission text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.agent_accounts a JOIN public.agent_assignments s ON s.agent_id=a.user_id WHERE a.user_id=_agent AND s.user_id=_user AND a.enabled AND a.permissions->>_permission='true') $$;
REVOKE ALL ON FUNCTION public.agent_can(uuid,uuid,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.agent_can(uuid,uuid,text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.agent_credit(_user uuid,_amount numeric,_note text,_request uuid,_profit boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _actor uuid:=auth.uid(); _balance numeric; _id uuid; BEGIN
 IF _actor IS NULL OR NOT public.agent_can(_actor,_user,CASE WHEN _profit THEN 'profit' ELSE 'transactions' END) THEN RAISE EXCEPTION 'Access denied'; END IF;
 IF _amount=0 OR abs(_amount)>1000000000 OR length(trim(_note))=0 THEN RAISE EXCEPTION 'Invalid adjustment'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(_request::text,0));
 IF EXISTS(SELECT 1 FROM public.agent_activity WHERE id=_request) THEN RETURN jsonb_build_object('duplicate',true); END IF;
 SELECT balance INTO _balance FROM public.wallets WHERE user_id=_user FOR UPDATE;
 IF _balance IS NULL OR _balance+_amount<0 THEN RAISE EXCEPTION 'Insufficient balance'; END IF;
 UPDATE public.wallets SET balance=balance+_amount,total_profit=coalesce(total_profit,0)+CASE WHEN _profit THEN _amount ELSE 0 END,updated_at=now() WHERE user_id=_user;
 INSERT INTO public.transactions(user_id,type,amount,status,note,metadata,client_key) VALUES(_user,CASE WHEN _profit THEN 'profit' ELSE 'adjustment' END,_amount,'approved','Agent manual adjustment: '||_note,jsonb_build_object('agentId',_actor,'source','Manual adjustment'),_request::text) RETURNING id INTO _id;
 INSERT INTO public.agent_activity(id,agent_id,user_id,action,detail) VALUES(_request,_actor,_user,CASE WHEN _profit THEN 'profit_adjustment' ELSE 'transaction_adjustment' END,jsonb_build_object('amount',_amount,'note',_note,'transactionId',_id));
 RETURN jsonb_build_object('duplicate',false,'balance',_balance+_amount); END $$;
REVOKE ALL ON FUNCTION public.agent_credit(uuid,numeric,text,uuid,boolean) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.agent_credit(uuid,numeric,text,uuid,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.attach_signup_agent() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE _link public.account_signup_links; BEGIN
 IF NEW.email_confirmed_at IS NOT NULL AND NEW.raw_user_meta_data->>'signup_token' ~* '^[0-9a-f-]{36}$' THEN
 SELECT * INTO _link FROM public.account_signup_links WHERE token=(NEW.raw_user_meta_data->>'signup_token')::uuid AND kind='agent' AND enabled AND expires_at>now();
 IF _link.token IS NOT NULL AND EXISTS(SELECT 1 FROM public.agent_accounts WHERE user_id=_link.agent_id AND enabled AND permissions->>'invites'='true') AND NOT public.has_role(NEW.id,'admin') THEN
 INSERT INTO public.agent_assignments(user_id,agent_id) VALUES(NEW.id,_link.agent_id) ON CONFLICT(user_id) DO NOTHING;
 INSERT INTO public.agent_activity(agent_id,user_id,action,detail) VALUES(_link.agent_id,NEW.id,'member_signup','{}'); END IF; END IF; RETURN NEW; END $$;
CREATE TRIGGER attach_signup_agent_after_confirmation AFTER UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL) EXECUTE FUNCTION public.attach_signup_agent();