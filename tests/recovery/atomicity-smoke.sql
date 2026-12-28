\set ON_ERROR_STOP on
-- Synthetic harness only; not a test of the recovered application schema.
BEGIN;
CREATE TEMP TABLE resource_probe (id integer PRIMARY KEY, enabled boolean NOT NULL);
CREATE TEMP TABLE audit_probe (resource_id integer PRIMARY KEY REFERENCES resource_probe(id));
INSERT INTO resource_probe VALUES (1,true),(2,true);
DO $$
BEGIN
  BEGIN
    UPDATE resource_probe SET enabled=false WHERE id=1;
    INSERT INTO audit_probe VALUES (1);
    UPDATE resource_probe SET enabled=false WHERE id=2;
    RAISE EXCEPTION 'Injected failure' USING ERRCODE='P7701';
  EXCEPTION WHEN SQLSTATE 'P7701' THEN NULL;
  END;
  IF (SELECT count(*) FROM resource_probe WHERE enabled) <> 2 OR EXISTS (SELECT 1 FROM audit_probe) THEN
    RAISE EXCEPTION 'Atomic rollback failed';
  END IF;
  RAISE NOTICE 'PASS: synthetic failure rolls back resources and audit';
  WITH changed AS (UPDATE resource_probe SET enabled=false WHERE enabled RETURNING id)
  INSERT INTO audit_probe SELECT id FROM changed;
  IF EXISTS (SELECT 1 FROM resource_probe WHERE enabled) OR (SELECT count(*) FROM audit_probe) <> 2 THEN
    RAISE EXCEPTION 'Retry failed';
  END IF;
  RAISE NOTICE 'PASS: synthetic retry succeeds';
  WITH changed AS (UPDATE resource_probe SET enabled=false WHERE enabled RETURNING id)
  INSERT INTO audit_probe SELECT id FROM changed;
  IF (SELECT count(*) FROM audit_probe) <> 2 THEN RAISE EXCEPTION 'Idempotency failed'; END IF;
  RAISE NOTICE 'PASS: synthetic retry is idempotent';
  -- A subsequent failure must not erase earlier successful work in the outer transaction.
  INSERT INTO resource_probe VALUES (3,true),(4,true);
  BEGIN
    WITH changed AS (UPDATE resource_probe SET enabled=false WHERE enabled RETURNING id)
    INSERT INTO audit_probe SELECT id FROM changed;
    RAISE EXCEPTION 'Injected post-audit failure' USING ERRCODE='P7702';
  EXCEPTION WHEN SQLSTATE 'P7702' THEN NULL;
  END;
  IF (SELECT array_agg(id ORDER BY id) FROM resource_probe WHERE enabled) IS DISTINCT FROM ARRAY[3,4]
     OR (SELECT array_agg(resource_id ORDER BY resource_id) FROM audit_probe) IS DISTINCT FROM ARRAY[1,2] THEN
    RAISE EXCEPTION 'Post-audit rollback corrupted prior work';
  END IF;
  WITH changed AS (UPDATE resource_probe SET enabled=false WHERE enabled RETURNING id)
  INSERT INTO audit_probe SELECT id FROM changed;
  IF EXISTS (SELECT 1 FROM resource_probe WHERE enabled)
     OR (SELECT array_agg(resource_id ORDER BY resource_id) FROM audit_probe) IS DISTINCT FROM ARRAY[1,2,3,4] THEN
    RAISE EXCEPTION 'Second batch retry failed';
  END IF;
  RAISE NOTICE 'PASS: synthetic post-audit failure preserves prior successful batch and retries';
END $$;
ROLLBACK;
