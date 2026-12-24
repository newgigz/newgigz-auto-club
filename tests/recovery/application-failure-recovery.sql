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
CREATE FUNCTION newgigz_internal.recovery_injected_failure() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN IF NEW.actor_type='system' AND NEW.action='method_disabled' THEN RAISE EXCEPTION 'Injected audit failure' USING ERRCODE='P7701'; END IF; RETURN NEW; END $$;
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
DO $$ DECLARE n bigint; BEGIN SELECT methods_disabled INTO n FROM newgigz_internal.run_authority_resource_expiration(); IF n<>1 THEN RAISE EXCEPTION 'Expected one expired method'; END IF; SELECT methods_disabled INTO n FROM newgigz_internal.run_authority_resource_expiration(); IF n<>0 THEN RAISE EXCEPTION 'Retry not idempotent'; END IF; END $$;
RESET ROLE;
SET CONSTRAINTS ALL IMMEDIATE;
ROLLBACK;
