# ADR-040: Single warehouse database with five schemas

| Field | Value |
|---|---|
| ID | ADR-040 |
| Title | Warehouse layout: `applications`, `bronzes`, `silvers`, `golds`, `reports` |
| Status | Proposed (tenant separation decided: `tenant_id` + RLS) |
| Date | 2026-12-30 |
| Deciders | Product owner, architecture team |

## Context

Data pulled from a tenant's sources must be stored in PostgreSQL. The product owner proposes one database with five schemas. [tenant-isolation](../../06-warehouse/tenant-isolation.md) currently recommends schema-per-workspace-per-layer because customer SQL runs against these tables and cross-tenant leakage is zero-tolerance.

## Decision

| Schema | Holds | Written by |
|---|---|---|
| `applications` | Platform metadata: workspaces, sources, pipelines, runs, catalog, audit, billing | The backend only |
| `bronzes` | Raw tenant data as received, append-only, plus `_batch_id,_source_id,_ingested_at` | Ingestion role |
| `silvers` | Cleaned, typed, deduplicated tenant data | Transform tasks |
| `golds` | Tenant-modelled facts, dimensions, marts | Tenant SQL models |
| `reports` | Chart and dashboard definitions, saved query results, snapshots and caches | Analytics module |

### Tenant separation: `tenant_id` column + RLS (decided by the product owner, 2026-12-30)

Every table in `bronzes`, `silvers`, `golds` and `reports` is shared by all tenants and carries `tenant_id` (the workspace id). Separation is enforced by PostgreSQL, not by query text:

1. `tenant_id uuid not null` is the first column of every tenant table and the first column of every index and primary key.
2. `ENABLE` and `FORCE ROW LEVEL SECURITY` on every tenant table. One policy: `USING (tenant_id = current_setting('app.tenant_id')::uuid)` plus the same `WITH CHECK`.
3. The gateway opens a transaction, runs `SET LOCAL app.tenant_id = ...` and `SET LOCAL ROLE kdata_tenant`, then runs the query. The role has no `BYPASSRLS`, is not a table owner and cannot `SET` the variable back (a missing variable matches nothing, never everything).
4. Tables are **partitioned by `LIST (tenant_id)`** (or `HASH` above a size threshold) so a tenant can be dropped, dumped or moved to a dedicated database without scanning others, and so one tenant's scans stay small.
5. **Tenant-designed Gold tables are created by the platform, not by raw `CREATE TABLE`.** The model builder adds `tenant_id`, the policy and the partition. Tenant SQL runs only as `SELECT`/`INSERT ... SELECT` through the gateway; DDL, `SET`, `RESET`, `COPY` to files, `pg_catalog` enumeration and security-definer functions are denied.
6. Pipelines and ingestion set `app.tenant_id` per task, so a bug in one task cannot write another tenant's rows (`WITH CHECK` rejects it).
7. Catalog visibility: users never read `pg_catalog`; the explorer reads the platform's own catalog in `applications`.
8. Dedicated or regulated tenants still move to their own database (same schema, same code); partitioning makes the move a partition copy.

**Accepted risk, and why it is acceptable only with the controls above:** one wrong policy or a role with `BYPASSRLS` would expose every tenant, whereas schema-per-tenant would not. The mandatory cross-tenant adversarial suite in [tenant-isolation](../../06-warehouse/tenant-isolation.md#verification) is a release gate and must cover RLS on every new table, `FORCE` on owners, and customer SQL attempts to change `app.tenant_id`. A CI check fails the build if any table in these four schemas lacks `tenant_id`, RLS or a partition.

Rejected: prefixed tables with per-workspace roles (growing catalog) and schema per workspace per layer (not the requested shape); both stay as escape hatches.

## Consequences

The "Today" section of tenant-isolation (`warehouse.rows` JSON store) is replaced by real typed tables created from discovered source schemas. Layer rules in [medallion-layers](../../06-warehouse/medallion-layers.md) are unchanged; only the physical container changes from per-workspace schemas to prefixed tables.
