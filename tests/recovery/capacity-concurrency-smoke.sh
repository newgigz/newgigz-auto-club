#!/usr/bin/env bash
set -euo pipefail
# Disposable CI database only. Synthetic model, NOT recovered application code.
[[ "${PGHOST:-}" == localhost && "${PGDATABASE:-}" == recovery_test && "${PGUSER:-}" == postgres && -z "${PGSERVICE:-}" && -z "${PGHOSTADDR:-}" ]] || exit 2
p(){ psql -X -v ON_ERROR_STOP=1 "$@"; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
p <<'SQL'
CREATE SCHEMA capacity_smoke;
CREATE TABLE capacity_smoke.dealers(id int PRIMARY KEY, capacity int NOT NULL);
CREATE TABLE capacity_smoke.vehicles(id int PRIMARY KEY, dealer int REFERENCES capacity_smoke.dealers, published boolean NOT NULL DEFAULT false);
INSERT INTO capacity_smoke.dealers VALUES(1,20);
INSERT INTO capacity_smoke.vehicles SELECT i,1,i<=19 FROM generate_series(1,22) i;
CREATE FUNCTION capacity_smoke.publish(p_id int) RETURNS void LANGUAGE plpgsql AS $$
DECLARE d int; cap int;
BEGIN
 SELECT dealer INTO STRICT d FROM capacity_smoke.vehicles WHERE id=p_id;
 SELECT capacity INTO STRICT cap FROM capacity_smoke.dealers WHERE id=d FOR UPDATE;
 IF (SELECT count(*) FROM capacity_smoke.vehicles WHERE dealer=d AND published AND id<>p_id)>=cap THEN
  RAISE EXCEPTION USING ERRCODE='P7720',MESSAGE='synthetic capacity reached';
 END IF;
 UPDATE capacity_smoke.vehicles SET published=true WHERE id=p_id;
END $$;
SQL
# Hold the dealer lock after publishing the twentieth vehicle.
PGAPPNAME=capacity_smoke_first p >"$tmp/first" 2>&1 <<'SQL' &
BEGIN;
SELECT capacity_smoke.publish(20);
SELECT pg_sleep(5);
COMMIT;
SQL
first=$!
ready=false
for i in $(seq 1 40); do
 if [[ "$(p -Atc "SELECT count(*) FROM pg_stat_activity WHERE application_name='capacity_smoke_first' AND wait_event='PgSleep'")" == 1 ]]; then ready=true; break; fi
 sleep 0.1
done
if [[ "$ready" != true ]]; then wait "$first" || true; cat "$tmp/first"; exit 1; fi
# The competing transaction must wait and then reject, not oversubscribe.
p <<'SQL'
SET lock_timeout='10s';
DO $$ BEGIN
 BEGIN
  PERFORM capacity_smoke.publish(21);
  RAISE EXCEPTION 'Unexpected twenty-first publication';
 EXCEPTION WHEN SQLSTATE 'P7720' THEN NULL;
 END;
END $$;
SQL
wait "$first"
p <<'SQL'
DO $$ BEGIN
 IF (SELECT count(*) FROM capacity_smoke.vehicles WHERE published)<>20 OR (SELECT published FROM capacity_smoke.vehicles WHERE id=21) THEN RAISE EXCEPTION 'Concurrent capacity invariant failed'; END IF;
END $$;
UPDATE capacity_smoke.vehicles SET published=false WHERE id=1;
SELECT capacity_smoke.publish(21);
UPDATE capacity_smoke.vehicles SET published=false WHERE id=2;
SELECT capacity_smoke.publish(22);
DO $$ BEGIN
 IF (SELECT count(*) FROM capacity_smoke.vehicles WHERE published)<>20 THEN RAISE EXCEPTION 'Replacement capacity invariant failed'; END IF;
END $$;
DROP SCHEMA capacity_smoke CASCADE;
SQL
echo 'PASS: synthetic concurrent capacity and repeated replacement smoke test; actual application enforcement unverified'
