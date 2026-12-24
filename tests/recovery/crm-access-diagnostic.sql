\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$ BEGIN
 IF current_database() <> 'newgigz_concurrency_test' THEN RAISE EXCEPTION 'Isolated recovery database required'; END IF;
 IF to_regclass('public.buyer_inquiries') IS NULL THEN RAISE EXCEPTION 'Buyer inquiry schema missing'; END IF;
END $$;
SELECT column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='buyer_inquiries' ORDER BY ordinal_position;
SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='public.buyer_inquiries'::regclass;
SELECT policyname,roles,cmd,qual,with_check FROM pg_policies WHERE schemaname='public' AND tablename='buyer_inquiries';
SELECT role_name,privilege,has_table_privilege(role_name,'public.buyer_inquiries',privilege) AS granted FROM (VALUES ('anon'),('authenticated'),('service_role')) r(role_name) CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE')) p(privilege);
SELECT conname,pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid='public.buyer_inquiries'::regclass;
ROLLBACK;
