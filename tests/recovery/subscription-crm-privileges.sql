\set ON_ERROR_STOP on
-- Proposed server-mediated write boundary. Run on isolated recovered database.
BEGIN READ ONLY;
DO $$
DECLARE rel text; role_name text; relation_oid oid;
BEGIN
 FOREACH rel IN ARRAY ARRAY['public.dealership_subscriptions','public.buyer_inquiries'] LOOP
  relation_oid:=to_regclass(rel);
  IF relation_oid IS NULL THEN RAISE EXCEPTION 'Missing relation %',rel; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=relation_oid AND relrowsecurity) THEN RAISE EXCEPTION 'RLS disabled: %',rel; END IF;
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
   IF has_table_privilege(role_name,relation_oid,'INSERT,UPDATE,DELETE,TRUNCATE') OR has_any_column_privilege(role_name,relation_oid,'INSERT,UPDATE') THEN RAISE EXCEPTION 'Direct browser mutation privilege: % on %',role_name,rel; END IF;
  END LOOP;
  IF has_table_privilege('anon',relation_oid,'SELECT') OR has_any_column_privilege('anon',relation_oid,'SELECT') THEN RAISE EXCEPTION 'Anonymous read privilege: %',rel; END IF;
 END LOOP;
 RAISE NOTICE 'PASS: minimum server-mediated subscription and CRM write boundary; RPC and owner read behavior remain unverified';
END $$;
ROLLBACK;
