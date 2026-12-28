# Database recovery handoff

## Blocking dependency
The public repository contains acceptance tests, not the authoritative application schema. The historical isolated Codespace database and schema-only export are the preferred recovery sources. Do not reconstruct production security policies from frontend assumptions.

## Authorized operator checklist
1. Reopen the existing Codespace for this repository, without deleting or rebuilding it. Confirm that the existing isolated PostgreSQL container and volume are present. Do not start a production connection.
2. Locate the historical schema-only export in the existing private home directory under newgigz-db-testing/schema/newgigz_public_schema.sql. Historical recorded SHA-256: 9b13de74a0eba5f3f9bb4610a99009ddd0468847fcb3c595cb179203370c23d4. Verify the checksum locally. A mismatch requires investigation, not overwriting the file.
3. Preserve the existing isolated database and take a private backup before changes. It contains later local-only security work not necessarily present in the earlier schema export. Verify that the database contains synthetic fixtures only before exporting any data.
4. Keep schema exports and backups in private storage outside the public repository. Review definitions for embedded secrets, private identifiers and environment-specific configuration before any transfer. Do not send passwords or connection strings in chat.
5. Establish an authorized terminal session in the existing Codespace. Run the recovery verifier against the isolated database only, after confirming the target identity. Record results and failures without exposing data or credentials.

## Existing isolated container verification
After preserving the original environment and confirming that the database contains synthetic fixtures only, obtain the recovery branch in a separate working tree without overwriting uncommitted files in the original checkout. From that recovery working tree, the authorized operator can run:

```bash
bash scripts/verify-existing-isolated-container.sh --confirm-isolated-synthetic-database
```

This uses the existing container's Unix socket, not a published port. It refuses unexpected network configuration, database identity or authentication-user baseline. A refusal is a reason to inspect the environment, not to relax safeguards or modify fixtures merely to make the check pass. The script is not a backup tool and does not establish that all non-authentication records are synthetic; that remains a prerequisite. Record the exit status and redacted output privately. No production connection or port exposure is required.

## Acceptance sequence
- Inspect schema, roles, grants, policies, triggers and scheduler identity.
- Reproduce historical Phase 7 security checks and the unconfirmed failure recovery test.
- Run publication inspection and trial acceptance against pending synthetic fixtures.
- Use a separate disposable fixture set for approved dealership capacity acceptance; do not mutate the original baseline to satisfy a test.
- Test actual concurrent publication and expiration behavior with separate connections.
- Verify managed authentication and private storage separately in an authorized nonproduction environment.
- Prepare reviewed migrations, backup and rollback evidence before requesting production approval.

## Decision boundary
No new paid services, production writes, automatic deployment, or public upload of database backups. Passing synthetic CI does not satisfy the database recovery or launch gates. If the original environment cannot be recovered, stop and obtain an authorized schema-only export and plan a reviewed reconstruction. Do not mark Phase 7 complete based on the handoff.

## Evidence to record
Date, isolated environment identity, schema checksum, test command, exit status, assertion counts, redacted failure messages, and reviewer. Record pending checks explicitly. The operator checklist is a proposed recovery procedure, not evidence of execution.
