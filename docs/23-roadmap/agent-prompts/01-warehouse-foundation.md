# Prompt 01 - Warehouse foundation (backend). Do this first.

Read `00-shared-context.md`, then implement ADR-040.

Deliver:
1. Migration creating schemas `applications`, `bronzes`, `silvers`, `golds`, `reports`; role `kdata_tenant` (NOLOGIN, no BYPASSRLS, not an owner) and grants (`USAGE` on the four data schemas; `SELECT` on `bronzes`/`silvers`; `SELECT` on `golds`/`reports`; writes only through the ingestion/transform roles you define). Decide and document in the migration which existing operational tables move under `applications` (do NOT break existing modules; if a move is risky, add the schema now and move in a later migration, and say so).
2. A warehouse module component `tenant_tables` that creates a tenant-shared table from a column list: adds `tenant_id uuid not null` first, primary key and indexes led by `tenant_id`, `ENABLE`+`FORCE ROW LEVEL SECURITY`, the `USING`+`WITH CHECK` policy on `current_setting('app.tenant_id')`, and `PARTITION BY LIST (tenant_id)` with a function that creates a tenant's partition on demand (idempotent) and drops it on workspace purge (extend `cmd/kdata/bootstrap/purge_workspaces.blood`).
3. A gateway function `with_tenant(workspace_id, layer, f)` that runs `SET LOCAL app.tenant_id` and `SET LOCAL ROLE kdata_tenant` inside one transaction and nothing outside it. A missing variable must return zero rows, never all rows.
4. Replace the JSON `warehouse.rows` store path only if it can be done without breaking the current UI; otherwise leave it and add the new path beside it (state which).
5. Tests (release gate): two workspaces with adversarial data; assert tenant A cannot SELECT/INSERT/UPDATE/DELETE tenant B rows through every path you added, cannot `SET`/`RESET` `app.tenant_id`, cannot create tables or read `pg_catalog` for other tenants' partitions, and that a table created without RLS or `tenant_id` fails a structural check test.
6. A structural check (script or Blood test) that fails when any table in the four data schemas lacks `tenant_id`, FORCE RLS or partitioning.
7. Update `docs/06-warehouse/*`, `docs/18-database/data-dictionary.md`.

Out of scope: connectors, pipelines UI.
