# Warehouse Tenant Isolation Strategy

## Options evaluated

| Option | Security | Isolation | Ops complexity | Query performance | Growth | Backup/restore | Cost | Migration |
|---|---|---|---|---|---|---|---|---|
| **A. Shared schemas, `tenant_id` column** | Weak: one missed predicate leaks; RLS helps but all tenants share tables | Logical only | Low | Good until tables get huge; noisy neighbours | Scales with partitions | Per-tenant restore is hard (delete/extract rows) | Lowest | Easy |
| **B. Schema per workspace (per layer)** | Strong: privilege boundary at schema + role | Good | Medium: many schemas, per-schema migrations | Good; independent stats and indexes | Catalog growth; cap per database | Per-tenant `pg_dump` is easy | Low | Moderate (loop over schemas) |
| **C. Database per tenant** | Strongest | Best (also separate connection pool, extensions, settings) | High: many databases, pools, migrations | Best isolation of load | Needs many connections/pool management | Simple per-tenant PITR (with cluster or separate cluster) | Highest | Hard at scale |
| **D. Hybrid** | Matches risk to tenant value | Per tier | Medium-high | Good | Flexible | Good | Balanced | Planned |

## Recommendation **[R]** — Hybrid (B by default, C for large or regulated tenants)

- **Default (Free, Individual, Team)**: option B inside shared warehouse databases. Each workspace gets its own layer schemas and roles; metadata tables in the operational DB use `tenant_id` + RLS (option A *only for platform metadata*, never for customer analytical data).
- **Dedicated (Business/Enterprise, or by policy)**: option C. The workspace's warehouse is its own database (possibly on a separate cluster). The same code path works because warehouse location is a property of the workspace (`warehouse_target`: cluster, database, credentials secret).
- **Why not A for customer data**: the brief makes cross-tenant leakage a zero-tolerance risk; customer-written SQL runs against the tables, so a row-filter-only design depends on every query being rewritten correctly. Schema and role boundaries are enforced by PostgreSQL even if the gateway has a bug.
- **Why not C for everyone**: connection counts, migration fan-out and cost for many small/free tenants.

Moving a workspace between targets (B → C) is an explicit, resumable platform operation: `pg_dump`/`pg_restore` of its schemas and `_ctl` rows, switch `warehouse_target`, verify, drop the source ([schema-management](schema-management.md#relocation)).

## Controls that apply to every option

1. Customer SQL never runs as a role with access to more than one workspace's schemas.
2. The gateway sets `search_path` to the workspace's schemas only and uses `SET LOCAL ROLE` to a tier role inside a read-only transaction.
3. Cross-schema references to other workspaces are denied by privileges (no `USAGE`), not by string checks.
4. Catalog leakage: `pg_catalog` and `information_schema` visibility is limited by PostgreSQL itself (users see objects they have privileges on); the gateway additionally blocks catalog functions that enumerate other schemas where not covered by privileges, and the explorer reads metadata from the platform's own catalog, never directly from `pg_catalog` **[R]**.
5. Extensions that read the filesystem or network (`file_fdw`, `dblink`, `postgres_fdw`, `adminpack`) are not installed in warehouse databases; untrusted languages are not installed ([threat-model](../19-security/threat-model.md)).
6. **RLS in the warehouse**: not used for tenant separation. It is available for *intra-workspace* row policies (Phase 4 data policies) and compiled into semantic queries ([query compilation](../09-semantic-layer/metric-governance-and-query-compilation.md#permission-filters)).

> **Proposed change:** [ADR-040](../24-decisions/adr/ADR-040-warehouse-schema-layout.md) moves customer data into one database with five schemas (`applications`, `bronzes`, `silvers`, `golds`, `reports`) and isolates tenants with a `tenant_id` column, forced row-level security and list partitioning, as the product owner decided. This supersedes the schema-per-workspace recommendation above and the "RLS is not used for tenant separation" control; the adversarial suite below becomes the main safeguard.

## Tenant growth and migration plan

Phase 1–3: warehouse database `kdata_wh_01`; cap on schemas per database configured; placement service picks the least loaded database with capacity. Beyond the cap or for dedicated tiers: new database or cluster. All placement logic lives in `warehouse` module's `placement` component; no other module knows where a workspace lives.

## Verification

A mandatory suite creates two workspaces with adversarial data and asserts that no API, gateway query (including crafted SQL), semantic query, AI-generated SQL, pipeline task, export or file path can read or write the other's data ([security testing](../20-testing/testing-strategy.md#security-tests)). It is a release gate.

## What the running backend does today

The recommendation above is the target. The current build uses **option A in a restricted form**, and only for the small row store that backs the temporary UI **[V]**:

| Aspect | Today |
|---|---|
| Storage | one table, `warehouse.rows`, in the operational PostgreSQL database; cells are a JSON array of strings |
| Tenant key | every row carries `workspace_id`; reads go through `read_dataset_rows_page(workspace, actor, dataset, limit, offset)` which first checks that the actor may view that workspace's dataset |
| Customer SQL | none exists; no gateway, so the SQL-injection and catalog-leak controls above have nothing to apply to yet |
| Per-workspace schemas, roles, `warehouse_target` | not built |
| Isolation test | module tests cover role checks; the adversarial two-workspace suite described under Verification is now implemented for ADR-040 tenant tables (`tenant_isolation_tests.blood`) |

### ADR-040 Foundation (implemented)

Migration `2026123001` adds schemas `applications`, `bronzes`, `silvers`, `golds`, `reports` and non-login, `NOBYPASSRLS` roles `kdata_tenant` (read-only across the four data schemas), `kdata_ingest` (append-only writer on `bronzes`), and `kdata_transform` (writer on `silvers`, `golds`, `reports`). `warehouse.create_tenant_table` creates LIST-partitioned tables led by `tenant_id uuid NOT NULL` with `ENABLE` + `FORCE ROW LEVEL SECURITY` (`USING` / `WITH CHECK` against `NULLIF(current_setting('app.tenant_id', true), '')::uuid` so missing tenant context matches zero rows). `warehouse.enter_tenant_scope`, `with_tenant_exec`, `with_tenant_scalar_i64`, and `with_tenant_query_json` apply `SET LOCAL search_path`, `set_config('app.tenant_id', ..., true)`, and `SET LOCAL ROLE` inside a single transaction. `validate_tenant_sql` rejects DDL, `SET`/`RESET`/`set_config`, `pg_catalog`/`information_schema`, `COPY`, multi-statement queries, and writes. `verify_warehouse_structure()` inspects PostgreSQL catalogs for compliance across all four data schemas, and `purge_expired_workspaces` calls `drop_tenant_partitions`. `warehouse.rows` remains intact alongside the new typed tables so the temporary UI continues working.

Consequences: a missed `workspace_id` predicate would leak rows, which is exactly the weakness the table marks for option A. Until the gateway exists, every new query on `warehouse.*`, `catalog.*` and `analytics.*` must filter by `workspace_id` and be reviewed for it ([technical debt](../01-discovery/technical-debt.md#debt-in-this-repository)). Moving to option B/D is required before any customer-written SQL is accepted.
