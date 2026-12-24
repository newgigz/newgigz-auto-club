\set ON_ERROR_STOP on
-- Isolated synthetic database only. No production records.
BEGIN;
DO $$
BEGIN
 IF (SELECT count(*) FROM public.dealerships WHERE (id,owner_user_id) IN (('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid,'22222222-2222-4222-8222-222222222222'::uuid),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,'33333333-3333-4333-8333-333333333333'::uuid)) AND status='pending')<>2 THEN RAISE EXCEPTION 'Synthetic fixtures missing'; END IF;
END $$;
SET LOCAL ROLE authenticated;
DO $$
DECLARE actor uuid; target uuid; affected bigint;
BEGIN
 FOR i IN 1..2 LOOP
  actor:=CASE WHEN i=1 THEN '22222222-2222-4222-8222-222222222222'::uuid ELSE '33333333-3333-4333-8333-333333333333'::uuid END;
  target:=CASE WHEN i=1 THEN 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid ELSE 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid END;
  PERFORM set_config('request.jwt.claim.sub',actor::text,true);
  PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',actor,'role','authenticated')::text,true);
  IF auth.uid() IS DISTINCT FROM actor OR public.is_auto_club_admin() IS DISTINCT FROM false THEN RAISE EXCEPTION 'Unexpected owner identity or admin privilege'; END IF;
  BEGIN
   UPDATE public.dealerships SET legal_name='SYNTHETIC UNAUTHORIZED CHANGE' WHERE id=target;
   GET DIAGNOSTICS affected=ROW_COUNT;
   IF affected<>0 THEN RAISE EXCEPTION 'Cross-owner update permitted'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
   DELETE FROM public.dealerships WHERE id=target;
   GET DIAGNOSTICS affected=ROW_COUNT;
   IF affected<>0 THEN RAISE EXCEPTION 'Cross-owner delete permitted'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
   INSERT INTO public.admin_users(user_id) VALUES(actor);
   RAISE EXCEPTION 'Admin self-enrollment permitted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
 END LOOP;
 RAISE NOTICE 'PASS: bidirectional dealership mutation denial and admin self-enrollment denial';
END $$;
ROLLBACK;
