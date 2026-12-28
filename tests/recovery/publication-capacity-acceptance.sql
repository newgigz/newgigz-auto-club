\set ON_ERROR_STOP on
-- Actual application RPC acceptance test, not a synthetic replacement implementation.
-- Requires a dedicated isolated fixture: approved synthetic dealer, active 20-slot trial,
-- exactly 19 published and 3 pending_review vehicles with valid approved primary photos.
-- No fixture creation or production access. Every change is rolled back.
BEGIN;
DO $$
DECLARE
 d constant uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
BEGIN
 IF current_database() NOT IN ('newgigz_concurrency_test','recovery_test') THEN RAISE EXCEPTION 'Isolated database required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.dealerships WHERE id=d AND owner_user_id='22222222-2222-4222-8222-222222222222' AND status='approved') THEN RAISE EXCEPTION 'Approved synthetic dealer fixture required'; END IF;
 IF public.get_dealership_listing_limit(d) IS DISTINCT FROM 20 THEN RAISE EXCEPTION '20-slot fixture required'; END IF;
 IF (SELECT count(*) FROM public.vehicles WHERE dealership_id=d AND status='published')<>19 OR (SELECT count(*) FROM public.vehicles WHERE dealership_id=d AND status='pending_review')<>3 THEN RAISE EXCEPTION 'Expected 19 published and 3 pending synthetic vehicles'; END IF;
 IF EXISTS(SELECT 1 FROM public.vehicles v WHERE v.dealership_id=d AND v.status IN ('published','pending_review') AND NOT EXISTS(SELECT 1 FROM public.vehicle_photos p WHERE p.vehicle_id=v.id AND p.is_primary AND p.status='approved')) THEN RAISE EXCEPTION 'Approved primary photograph fixtures required'; END IF;
END $$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
SELECT set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',true);
DO $$
DECLARE
 d constant uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 candidates uuid[];
 original uuid[];
 rejected boolean := false;
 err text;
BEGIN
 IF auth.uid() IS DISTINCT FROM '11111111-1111-4111-8111-111111111111'::uuid OR public.is_auto_club_admin() IS DISTINCT FROM true THEN RAISE EXCEPTION 'Synthetic administrator required'; END IF;
 SELECT array_agg(id ORDER BY id) INTO candidates FROM public.vehicles WHERE dealership_id=d AND status='pending_review';
 SELECT array_agg(id ORDER BY id) INTO original FROM public.vehicles WHERE dealership_id=d AND status='published';
 IF cardinality(candidates) IS DISTINCT FROM 3 OR cardinality(original) IS DISTINCT FROM 19 THEN RAISE EXCEPTION 'Administrator cannot see required fixtures'; END IF;
 PERFORM public.review_vehicle(candidates[1],'published','Synthetic acceptance test: twentieth listing');
 IF (SELECT count(*) FROM public.vehicles WHERE dealership_id=d AND status='published')<>20 THEN RAISE EXCEPTION 'Twentieth publication failed'; END IF;
 BEGIN
  PERFORM public.review_vehicle(candidates[2],'published','Synthetic acceptance test: excess listing');
 EXCEPTION WHEN OTHERS THEN
  GET STACKED DIAGNOSTICS err=MESSAGE_TEXT;
  IF err !~* '(limit|capacity|entitlement|subscription)' THEN RAISE; END IF;
  rejected:=true;
 END;
 IF NOT rejected THEN RAISE EXCEPTION 'Twenty-first publication was not rejected'; END IF;
 IF (SELECT status FROM public.vehicles WHERE id=candidates[2]) IS DISTINCT FROM 'pending_review' OR (SELECT count(*) FROM public.vehicles WHERE dealership_id=d AND status='published')<>20 THEN RAISE EXCEPTION 'Rejected publication changed inventory'; END IF;
 FOR i IN 1..2 LOOP
  PERFORM public.review_vehicle(original[i],'archived','Synthetic acceptance test: release occupied slot');
  IF (SELECT count(*) FROM public.vehicles WHERE dealership_id=d AND status='published')<>19 THEN RAISE EXCEPTION 'Slot release failed'; END IF;
  PERFORM public.review_vehicle(candidates[i+1],'published','Synthetic acceptance test: eligible replacement');
  IF (SELECT count(*) FROM public.vehicles WHERE dealership_id=d AND status='published')<>20 THEN RAISE EXCEPTION 'Replacement failed'; END IF;
 END LOOP;
 RAISE NOTICE 'PASS: actual application RPC capacity, excess rejection and two eligible replacements';
END $$;
ROLLBACK;
