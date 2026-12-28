\set ON_ERROR_STOP on
-- Read-only inspection of recovered publication enforcement. No customer rows.
BEGIN READ ONLY;
DO $$
BEGIN
 IF current_database() NOT IN ('newgigz_concurrency_test','recovery_test') THEN RAISE EXCEPTION 'Isolated database required'; END IF;
 IF to_regclass('public.vehicles') IS NULL OR to_regclass('public.dealerships') IS NULL OR to_regclass('public.dealership_subscriptions') IS NULL OR to_regclass('public.vehicle_photos') IS NULL THEN RAISE EXCEPTION 'Publication schema incomplete'; END IF;
 IF to_regprocedure('public.get_dealership_listing_limit(uuid)') IS NULL OR to_regprocedure('public.review_vehicle(uuid,text,text)') IS NULL THEN RAISE EXCEPTION 'Publication routines missing; inspect recovered signatures'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.vehicles'::regclass AND NOT tgisinternal AND tgenabled IN ('O','A') AND (tgtype & 2)=2 AND (tgtype & 16)=16) THEN RAISE EXCEPTION 'No enabled BEFORE UPDATE vehicle trigger'; END IF;
END $$;
-- Inspect all relevant trigger definitions and functions, not just their names.
SELECT t.tgrelid::regclass AS relation,t.tgname,t.tgenabled,pg_get_triggerdef(t.oid) AS trigger_definition,pg_get_functiondef(t.tgfoid) AS function_definition
FROM pg_trigger t WHERE NOT t.tgisinternal AND t.tgrelid IN ('public.vehicles'::regclass,'public.dealerships'::regclass,'public.dealership_subscriptions'::regclass,'public.vehicle_photos'::regclass)
ORDER BY t.tgrelid::regclass::text,t.tgname;
SELECT p.oid::regprocedure AS routine,p.prosecdef,p.proconfig,pg_get_functiondef(p.oid) AS definition
FROM pg_proc p WHERE p.oid IN (to_regprocedure('public.get_dealership_listing_limit(uuid)'),to_regprocedure('public.review_vehicle(uuid,text,text)'));
SELECT tablename,policyname,roles,cmd,qual,with_check FROM pg_policies WHERE schemaname='public' AND tablename IN ('vehicles','vehicle_photos','dealership_subscriptions') ORDER BY tablename,policyname;
ROLLBACK;
-- Inspection only: does not establish capacity or concurrency correctness.
