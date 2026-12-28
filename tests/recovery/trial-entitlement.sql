\set ON_ERROR_STOP on
-- Rollback-only functional test of the actual database entitlement function.
-- Requires recovered synthetic fixtures and privileged local test connection.
BEGIN;
DO $$
DECLARE
 d constant uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 other_d constant uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
 t constant timestamptz := transaction_timestamp();
BEGIN
 IF current_database() NOT IN ('newgigz_concurrency_test','recovery_test') THEN RAISE EXCEPTION 'Isolated database required'; END IF;
 IF (SELECT count(*) FROM public.dealerships WHERE (id,owner_user_id) IN ((d,'22222222-2222-4222-8222-222222222222'::uuid),(other_d,'33333333-3333-4333-8333-333333333333'::uuid)) AND status='pending')<>2 THEN RAISE EXCEPTION 'Synthetic fixtures missing'; END IF;
 IF EXISTS(SELECT 1 FROM public.dealership_subscriptions WHERE dealership_id IN (d,other_d)) THEN RAISE EXCEPTION 'Expected clean subscription fixtures'; END IF;
 IF public.get_dealership_listing_limit(d) IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'Missing subscription must yield zero'; END IF;
 INSERT INTO public.dealership_subscriptions(dealership_id,status,trial_started_at,trial_ends_at,trial_listing_limit)
 VALUES(d,'trial',t,t+interval '6 months',20);
 IF public.get_dealership_listing_limit(d) IS DISTINCT FROM 20 THEN RAISE EXCEPTION 'Trial start boundary or 20 listing entitlement failed'; END IF;
 IF public.get_dealership_listing_limit(other_d) IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'Entitlement leaked to other dealership'; END IF;
 UPDATE public.dealership_subscriptions SET trial_started_at=t-interval '6 months',trial_ends_at=t WHERE dealership_id=d;
 IF public.get_dealership_listing_limit(d) IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'Trial end boundary must be exclusive'; END IF;
 UPDATE public.dealership_subscriptions SET trial_started_at=t+interval '1 day',trial_ends_at=t+interval '1 day'+interval '6 months' WHERE dealership_id=d;
 IF public.get_dealership_listing_limit(d) IS DISTINCT FROM 0 THEN RAISE EXCEPTION 'Future trial must yield zero'; END IF;
 UPDATE public.dealership_subscriptions SET trial_started_at=t-interval '1 month',trial_ends_at=t+interval '5 months' WHERE dealership_id=d;
 IF public.get_dealership_listing_limit(d) IS DISTINCT FROM 20 THEN RAISE EXCEPTION 'Active trial entitlement failed'; END IF;
 RAISE NOTICE 'PASS: six database trial entitlement assertions; publication count and concurrency require separate tests';
END $$;
ROLLBACK;
