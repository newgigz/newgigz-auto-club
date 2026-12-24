\set ON_ERROR_STOP on
-- Requires the original isolated synthetic fixtures. Never use production.
BEGIN;
DO $$
BEGIN
 IF (SELECT count(*) FROM public.dealerships WHERE (id,owner_user_id) IN (('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,'22222222-2222-4222-8222-222222222222'::uuid),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,'33333333-3333-4333-8333-333333333333'::uuid)) AND status='pending')<>2 THEN RAISE EXCEPTION 'Required synthetic pending dealership fixtures missing'; END IF;
END $$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
SELECT set_config('request.jwt.claims','{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',true);
DO $$
BEGIN
 IF auth.uid() IS DISTINCT FROM '22222222-2222-4222-8222-222222222222'::uuid THEN RAISE EXCEPTION 'Synthetic identity mismatch'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.dealerships WHERE id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') THEN RAISE EXCEPTION 'Owner cannot see own pending dealership'; END IF;
 IF EXISTS(SELECT 1 FROM public.dealerships WHERE id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') THEN RAISE EXCEPTION 'Cross-owner pending dealership exposed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','33333333-3333-4333-8333-333333333333',true);
SELECT set_config('request.jwt.claims','{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',true);
DO $$
BEGIN
 IF auth.uid() IS DISTINCT FROM '33333333-3333-4333-8333-333333333333'::uuid THEN RAISE EXCEPTION 'Synthetic identity mismatch'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.dealerships WHERE id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') THEN RAISE EXCEPTION 'Second owner cannot see own pending dealership'; END IF;
 IF EXISTS(SELECT 1 FROM public.dealerships WHERE id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') THEN RAISE EXCEPTION 'Reverse cross-owner pending dealership exposed'; END IF;
 RAISE NOTICE 'PASS: two-way pending dealership read isolation';
END $$;
ROLLBACK;
