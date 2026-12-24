\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$
DECLARE rel text; oid_value oid;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon' AND NOT rolbypassrls AND NOT rolsuper) THEN RAISE EXCEPTION 'Unsafe or missing anon role'; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated' AND NOT rolbypassrls AND NOT rolsuper) THEN RAISE EXCEPTION 'Unsafe or missing authenticated role'; END IF;
 FOREACH rel IN ARRAY ARRAY['public.dealerships','public.admin_users','public.dealer_authority_verification_methods','public.dealer_authority_contacts','public.dealer_authority_verification_attempts','public.dealer_authority_operational_audit','public.buyer_inquiries','public.dealership_subscriptions'] LOOP
  oid_value:=to_regclass(rel);
  IF oid_value IS NULL THEN RAISE EXCEPTION 'Missing required relation %',rel; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid=oid_value AND relrowsecurity) THEN RAISE EXCEPTION 'RLS disabled on %',rel; END IF;
  IF has_table_privilege('anon',oid_value,'INSERT,UPDATE,DELETE,TRUNCATE') OR has_any_column_privilege('anon',oid_value,'INSERT,UPDATE') THEN RAISE EXCEPTION 'Anonymous mutation privilege on %',rel; END IF;
  IF rel<>'public.dealerships' AND (has_table_privilege('anon',oid_value,'SELECT') OR has_any_column_privilege('anon',oid_value,'SELECT')) THEN RAISE EXCEPTION 'Anonymous read privilege on %',rel; END IF;
 END LOOP;
 RAISE NOTICE 'PASS: minimum sensitive relation privilege baseline; policy behavior tests still required';
END $$;
ROLLBACK;
