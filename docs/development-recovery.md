# Development recovery

## Status
Existing development must be preserved. Prior conversation reports six of eighteen phases complete and 808 passing validation checks; these results have not yet been independently reproduced in CI. The next planned milestone is Phase 7 expiration failure recovery testing.

## Recovery gates
1. Inventory the existing Codespaces checkout and isolated PostgreSQL test environment. Preserve schema, migrations and synthetic test fixtures; do not export credentials or production data.
2. Compare recovered schema against version-controlled migrations and identify missing changes. Review all material before committing, because this repository is public.
3. Build reproducible isolated PostgreSQL tests with simulated authentication and storage where necessary. Clearly distinguish simulations from managed-service integration tests.
4. Reproduce prior checks, then test atomic expiration failure recovery, retry idempotency, concurrent execution, and audit persistence. Verify least privilege and rollback behavior.
5. Validate scheduler compatibility in a nonproduction environment. Keep scheduler disabled until approved.
6. Prepare reviewed migrations, backups and rollback plans before any production change.

## Safety rules
No production credentials or customer records in Git. No production database modifications or automatic deployment without explicit approval. Use isolated branches and reviewable changes. Do not delete existing Codespaces or test containers. Report actual test results, not projected counts.

## Outstanding access
GitHub write access confirmed. Direct access to the existing Codespaces terminal and PostgreSQL test database has not been established. This document does not claim recovery or test execution has occurred.
