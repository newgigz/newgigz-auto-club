\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$ BEGIN
 IF current_database() <> 'newgigz_concurrency_test' THEN RAISE EXCEPTION 'Isolated recovery database required'; END IF;
 IF to_regclass('public.dealership_subscriptions') IS NULL OR to_regclass('public.dealership_subscription_history') IS NULL THEN RAISE EXCEPTION 'Subscription schema missing'; END IF;
END $$;
SELECT c.relname,c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ('dealership_subscriptions','dealership_subscription_history');
SELECT tablename,policyname,roles,cmd,qual,with_check FROM pg_policies WHERE schemaname='public' AND tablename IN ('dealership_subscriptions','dealership_subscription_history');
SELECT table_name,grantee,privilege_type FROM information_schema.role_table_grants WHERE table_schema='public' AND table_name IN ('dealership_subscriptions','dealership_subscription_history') AND grantee IN ('anon','authenticated','service_role','PUBLIC');
SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND tablename IN ('dealership_subscriptions','dealership_subscription_history');
ROLLBACK;
