\set ON_ERROR_STOP on
-- Read-only checks for the recovered, isolated application database.
BEGIN READ ONLY;
DO $$
DECLARE r text; f oid := 'newgigz_internal.run_authority_resource_expiration()'::regprocedure;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE oid=f AND prosecdef AND proowner=(SELECT oid FROM pg_roles WHERE rolname='postgres') AND proconfig @> ARRAY['search_path=""']) THEN RAISE EXCEPTION 'Scheduler function security configuration invalid'; END IF;
 FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role','newgigz_scheduler'] LOOP
  IF has_function_privilege(r,f,'EXECUTE') OR has_schema_privilege(r,'newgigz_internal','USAGE') THEN RAISE EXCEPTION 'Unexpected scheduler access for %',r; END IF;
 END LOOP;
 IF EXISTS (SELECT 1 FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid=f AND a.grantee=0 AND a.privilege_type='EXECUTE') THEN RAISE EXCEPTION 'PUBLIC scheduler execution exposed'; END IF;
 IF EXISTS (SELECT 1 FROM newgigz_internal.system_execution_context) THEN RAISE EXCEPTION 'Unexpected persisted execution context'; END IF;
 IF EXISTS (SELECT 1 FROM newgigz_internal.system_identities WHERE system_code='AUTHORITY_RESOURCE_EXPIRATION' AND is_active) THEN RAISE EXCEPTION 'Scheduler must remain inactive during recovery'; END IF;
 RAISE NOTICE 'PASS: recovered scheduler security baseline';
END $$;
ROLLBACK;
