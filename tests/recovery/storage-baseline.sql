\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$
DECLARE b record;
BEGIN
 IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN RAISE EXCEPTION 'Storage schema missing'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid='storage.objects'::regclass AND relrowsecurity) THEN RAISE EXCEPTION 'Storage object RLS disabled'; END IF;
 SELECT * INTO b FROM storage.buckets WHERE id='dealer-verification';
 IF NOT FOUND THEN RAISE EXCEPTION 'Verification bucket missing'; END IF;
 IF b.public IS DISTINCT FROM false OR b.file_size_limit IS NULL OR b.file_size_limit<=0 OR b.file_size_limit>10485760 OR b.allowed_mime_types IS DISTINCT FROM ARRAY['application/pdf']::text[] THEN RAISE EXCEPTION 'Unsafe verification bucket configuration'; END IF;
 SELECT * INTO b FROM storage.buckets WHERE id='vehicle-photos';
 IF NOT FOUND THEN RAISE EXCEPTION 'Vehicle photo bucket missing'; END IF;
 IF b.public IS DISTINCT FROM false OR b.file_size_limit IS NULL OR b.file_size_limit<=0 OR b.file_size_limit>1048576 OR b.allowed_mime_types IS NULL OR cardinality(b.allowed_mime_types)=0 OR NOT (b.allowed_mime_types <@ ARRAY['image/jpeg','image/png','image/webp']::text[]) THEN RAISE EXCEPTION 'Unsafe photo bucket configuration'; END IF;
 RAISE NOTICE 'PASS: private storage configuration baseline; actual object access and API enforcement not tested';
END $$;
ROLLBACK;
