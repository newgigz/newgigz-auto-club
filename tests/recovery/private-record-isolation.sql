\set ON_ERROR_STOP on
-- Run only on isolated synthetic database with seeded private records for both owners.
BEGIN;
DO $$
DECLARE rel text; n bigint;
BEGIN
 FOREACH rel IN ARRAY ARRAY['dealership_documents','vehicles'] LOOP
  FOR i IN 1..2 LOOP
   EXECUTE format('SELECT count(*) FROM public.%I WHERE dealership_id=$1 %s',rel,CASE WHEN rel='vehicles' THEN 'AND status=''draft''' ELSE '' END) INTO n USING CASE WHEN i=1 THEN 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid ELSE 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid END;
   IF n=0 THEN RAISE EXCEPTION 'Missing synthetic private fixture: % owner %',rel,i; END IF;
  END LOOP;
 END LOOP;
END $$;
SET LOCAL ROLE authenticated;
DO $$
DECLARE owner_id uuid; other_id uuid; actor uuid; rel text; n bigint;
BEGIN
 FOR i IN 1..2 LOOP
  owner_id:=CASE WHEN i=1 THEN 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid ELSE 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid END;
  other_id:=CASE WHEN i=1 THEN 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid ELSE 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid END;
  actor:=CASE WHEN i=1 THEN '22222222-2222-4222-8222-222222222222'::uuid ELSE '33333333-3333-4333-8333-333333333333'::uuid END;
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated')::text,true);
  IF auth.uid() IS DISTINCT FROM actor THEN RAISE EXCEPTION 'Identity mismatch'; END IF;
  FOREACH rel IN ARRAY ARRAY['dealership_documents','vehicles'] LOOP
   EXECUTE format('SELECT count(*) FROM public.%I WHERE dealership_id=$1 %s',rel,CASE WHEN rel='vehicles' THEN 'AND status=''draft''' ELSE '' END) INTO n USING other_id;
   IF n<>0 THEN RAISE EXCEPTION 'Cross-owner private record exposure: %',rel; END IF;
  END LOOP;
 END LOOP;
 RAISE NOTICE 'PASS: bidirectional private document and draft inventory read isolation';
END $$;
ROLLBACK;
