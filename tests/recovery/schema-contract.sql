\set ON_ERROR_STOP on
-- Run against an isolated recovered application database, never as a deployment.
BEGIN READ ONLY;
DO $$
DECLARE missing text[];
BEGIN
  SELECT array_agg(name ORDER BY name) INTO missing
  FROM unnest(ARRAY['public.dealerships','public.dealer_licensing_authorities','public.dealer_license_namespaces','public.dealer_authority_verification_methods','public.dealer_authority_contacts','public.dealer_authority_verification_attempts','public.dealer_authority_operational_audit','newgigz_internal.system_identities','newgigz_internal.system_execution_context']) AS t(name)
  WHERE to_regclass(name) IS NULL;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Recovery incomplete: missing relations %', missing; END IF;
  SELECT array_agg(name ORDER BY name) INTO missing
  FROM unnest(ARRAY['public.is_auto_club_admin()','public.is_authority_verification_method_eligible(uuid)','public.is_authority_contact_eligible(uuid)','newgigz_internal.run_authority_resource_expiration()']) AS t(name)
  WHERE to_regprocedure(name) IS NULL;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'Recovery incomplete: missing routines %', missing; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='newgigz_scheduler' AND NOT rolcanlogin AND NOT rolsuper AND NOT rolbypassrls) THEN RAISE EXCEPTION 'Scheduler role contract failed'; END IF;
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='newgigz_internal' AND c.relname IN ('system_identities','system_execution_context') AND NOT c.relrowsecurity) THEN RAISE EXCEPTION 'Internal RLS contract failed'; END IF;
  RAISE NOTICE 'PASS: minimum recovered application schema contract';
END $$;
ROLLBACK;
