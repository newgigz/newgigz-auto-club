\set ON_ERROR_STOP on
BEGIN READ ONLY;
-- Run against the recovered isolated database, not production.
DO $$ BEGIN IF current_database() <> 'newgigz_concurrency_test' THEN RAISE EXCEPTION 'Isolated test database required'; END IF; END $$;
SELECT count(*) AS duplicate_dealer_vin_groups FROM (SELECT dealership_id,upper(btrim(vin)) FROM public.vehicles GROUP BY 1,2 HAVING count(*)>1) AS duplicates;
SELECT indexname,indexdef FROM pg_indexes WHERE schemaname='public' AND tablename='vehicles' AND indexdef ILIKE '%vin%';
ROLLBACK;
