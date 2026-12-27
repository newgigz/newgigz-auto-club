\set ON_ERROR_STOP on
-- Requires the original isolated synthetic fixture database. Never run on production.
BEGIN;
SET LOCAL statement_timeout='120s';
DO $$ BEGIN
 IF current_database() <> 'newgigz_concurrency_test' THEN RAISE EXCEPTION 'Synthetic fixture database required'; END IF;
 IF (SELECT count(*) FROM public.dealer_authority_verification_methods) <> 4 OR (SELECT count(*) FROM public.dealer_authority_contacts) <> 4 OR (SELECT count(*) FROM public.dealer_authority_verification_attempts) <> 10 OR (SELECT count(*) FROM public.dealer_authority_operational_audit) <> 15 THEN RAISE EXCEPTION 'Unexpected historical fixture baseline'; END IF;
 IF EXISTS (SELECT 1 FROM newgigz_internal.system_execution_context) OR EXISTS (SELECT 1 FROM newgigz_internal.system_identities WHERE is_active) THEN RAISE EXCEPTION 'Unsafe scheduler baseline'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
UPDATE public.dealer_authority_verification_methods SET next_review_at=clock_timestamp()+interval '20 seconds' WHERE method_code='RPC_COMMIT_TEST' AND is_enabled;
-- Reverify the historical synthetic contact through the controlled RPCs.
GRANT EXECUTE ON FUNCTION public.verify_authority_contact(uuid,text,text,timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_authority_contact_enabled(uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_authority_contact_primary(uuid,boolean) TO authenticated;
SET LOCAL ROLE authenticated;
SELECT public.verify_authority_contact('86025d1d-dd87-4579-a69f-6d5c492be97f','https://example.test/contact','Synthetic recovery fixture verification',clock_timestamp()+interval '20 seconds');
SELECT public.set_authority_contact_enabled('86025d1d-dd87-4579-a69f-6d5c492be97f',true);
SELECT public.set_authority_contact_primary('86025d1d-dd87-4579-a69f-6d5c492be97f',true);
RESET ROLE;
REVOKE EXECUTE ON FUNCTION public.verify_authority_contact(uuid,text,text,timestamptz) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.set_authority_contact_enabled(uuid,boolean) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.set_authority_contact_primary(uuid,boolean) FROM authenticated;
-- Use a future deadline, then wait for natural expiration without bypassing guards.
SELECT pg_sleep(21);
CREATE TEMP TABLE recovery_methods AS SELECT * FROM public.dealer_authority_verification_methods;
CREATE TEMP TABLE recovery_audit AS SELECT * FROM public.dealer_authority_operational_audit;
CREATE TEMP TABLE recovery_contacts AS SELECT * FROM public.dealer_authority_contacts;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM recovery_methods WHERE method_code='RPC_COMMIT_TEST' AND is_enabled AND next_review_at<=clock_timestamp()) THEN RAISE EXCEPTION 'Expired enabled synthetic method required'; END IF; END $$;
SELECT set_config('request.jwt.claim.sub','',true);
SELECT set_config('request.jwt.claims','{}',true);
UPDATE newgigz_internal.system_identities SET is_active=true WHERE system_code='AUTHORITY_RESOURCE_EXPIRATION';
GRANT USAGE ON SCHEMA newgigz_internal TO newgigz_scheduler;
GRANT EXECUTE ON FUNCTION newgigz_internal.run_authority_resource_expiration() TO newgigz_scheduler;
CREATE FUNCTION newgigz_internal.recovery_injected_failure() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN IF NEW.actor_type='system' AND NEW.action='contact_disabled' THEN IF NOT EXISTS (SELECT 1 FROM public.dealer_authority_operational_audit WHERE actor_type='system' AND action='method_disabled' AND method_id IN (SELECT id FROM public.dealer_authority_verification_methods WHERE method_code='RPC_COMMIT_TEST')) THEN RAISE EXCEPTION 'Expected preceding method audit missing'; END IF; RAISE EXCEPTION 'Injected contact audit failure' USING ERRCODE='P7701'; END IF; RETURN NEW; END $$;
CREATE TRIGGER zz_recovery_injected_failure AFTER INSERT ON public.dealer_authority_operational_audit FOR EACH ROW EXECUTE FUNCTION newgigz_internal.recovery_injected_failure();
SET LOCAL ROLE newgigz_scheduler;
DO $$ BEGIN BEGIN PERFORM * FROM newgigz_internal.run_authority_resource_expiration(); RAISE EXCEPTION 'Expected injected failure did not occur'; EXCEPTION WHEN SQLSTATE 'P7701' THEN NULL; END; END $$;
RESET ROLE;
DO $$ BEGIN
 IF EXISTS ((SELECT * FROM public.dealer_authority_verification_methods EXCEPT SELECT * FROM recovery_methods) UNION ALL (SELECT * FROM recovery_methods EXCEPT SELECT * FROM public.dealer_authority_verification_methods)) THEN RAISE EXCEPTION 'Method rollback failed'; END IF;
 IF EXISTS ((SELECT * FROM public.dealer_authority_operational_audit EXCEPT SELECT * FROM recovery_audit) UNION ALL (SELECT * FROM recovery_audit EXCEPT SELECT * FROM public.dealer_authority_operational_audit)) THEN RAISE EXCEPTION 'Audit rollback failed'; END IF;
 IF EXISTS ((SELECT * FROM public.dealer_authority_contacts EXCEPT SELECT * FROM recovery_contacts) UNION ALL (SELECT * FROM recovery_contacts EXCEPT SELECT * FROM public.dealer_authority_contacts)) THEN RAISE EXCEPTION 'Contact rollback failed'; END IF;
 IF EXISTS (SELECT 1 FROM newgigz_internal.system_execution_context) THEN RAISE EXCEPTION 'Context cleanup failed'; END IF;
END $$;
DROP TRIGGER zz_recovery_injected_failure ON public.dealer_authority_operational_audit;
DROP FUNCTION newgigz_internal.recovery_injected_failure();
SET LOCAL ROLE newgigz_scheduler;
DO $$ DECLARE m bigint; c bigint; BEGIN SELECT methods_disabled,contacts_disabled INTO m,c FROM newgigz_internal.run_authority_resource_expiration(); IF m<>1 OR c<>1 THEN RAISE EXCEPTION 'Expected one expired method and contact'; END IF; SELECT methods_disabled,contacts_disabled INTO m,c FROM newgigz_internal.run_authority_resource_expiration(); IF m<>0 OR c<>0 THEN RAISE EXCEPTION 'Retry not idempotent'; END IF; END $$;
RESET ROLE;
DO $ BEGIN
 IF EXISTS (SELECT 1 FROM newgigz_internal.system_execution_context) THEN RAISE EXCEPTION 'Context remains after retry'; END IF;
 IF EXISTS (SELECT 1 FROM public.dealer_authority_contacts WHERE id='86025d1d-dd87-4579-a69f-6d5c492be97f' AND (is_enabled OR is_primary)) THEN RAISE EXCEPTION 'Expired contact remains enabled or primary'; END IF;
 IF (SELECT count(*) FROM public.dealer_authority_operational_audit WHERE actor_type='system') <> (SELECT count(*) FROM recovery_audit WHERE actor_type='system')+2 THEN RAISE EXCEPTION 'Expected exactly two new system audit events'; END IF;
END $;
SET CONSTRAINTS ALL IMMEDIATE;
ROLLBACK;
