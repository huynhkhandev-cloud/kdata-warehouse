# Schema Management Subsystem

Owner module: `warehouse`. It is the **only** component allowed to execute DDL against warehouse databases. Tasks, users and AI request changes; the schema manager validates and applies them.

## What the platform knows about every schema/dataset

| Knowledge | Where |
|---|---|
| Owning tenant and workspace | `warehouse.dataset.workspace_id` |
| Layer, name, kind (table/view), columns, key | `warehouse.dataset`, `warehouse.dataset_column` |
| Producing pipeline, task and transformation | `warehouse.dataset_producer` (from the orchestration graph) |
| Source connector/connection for Bronze | `warehouse.dataset_source` |
| Last materialization and version | `warehouse.dataset_version` |
| Downstream dependents | Lineage edges ([metadata](../08-metadata-and-governance/metadata-catalog-and-lineage.md)) |
| Who can read | Permissions (`warehouse:browse:*`, resource grants) |

## Operations

| Operation | Flow |
|---|---|
| **Workspace provisioning** | Create layer schemas and roles with generated names, grant privileges, set role defaults, register in `warehouse.workspace_target`, create `_ctl` rows. Idempotent; recorded as a provisioning event |
| **Dataset creation** | Triggered by a first materialization or an explicit request; validates name, columns and types against the platform type system; executes `CREATE TABLE` in the layer schema; registers metadata in the same step (compensated if the registration fails) |
| **Validation** | Names match `[a-z][a-z0-9_]{0,62}`; reserved prefixes (`_`, `pg_`) rejected; type mapping known; key columns exist |
| **Migration (additive)** | Add nullable column, add index, widen type: applied online, version bumped |
| **Migration (breaking)** | Drop/rename column, narrow type: requires impact analysis (downstream models, metrics, dashboards listed), confirmation, and creates a new dataset version; applied as shadow table + swap |
| **Versioning** | `dataset_version` per materialization and `schema_version` per structural change. Dashboards and metrics reference the dataset id, not a physical table version |
| **Deletion** | Soft delete (hidden, `pending_drop`) with a grace period, then `DROP`; blocked while a published metric or dashboard depends on it unless forced by an owner with `dataset:delete` and acknowledgment of the impact list |
| **Retention** | Scheduled tasks drop partitions/delete batches older than policy; records a retention event |
| **Indexing** | Optional per dataset; suggested from query history; created `CONCURRENTLY` with entitlement-based limits; index inventory visible to authorized users |

## Platform migrations vs tenant migrations

- **Platform-owned objects** (`_ctl`, `_sys`, role templates): versioned migrations applied by a migration runner to every warehouse database, tracked in `_ctl.migration`. Rolling: backward-compatible first, cleanup in a later release.
- **Tenant-owned objects**: changed only through dataset operations above, never by the platform migration runner.

## Relocation

Moving a workspace to another warehouse target: lock writes for the workspace → `pg_dump` its schemas and `_ctl` rows → restore on the target → verify row counts and checksums per table → switch `workspace_target` → release writes → keep the source for a retention window → drop. Resumable and audited; progress shown in platform administration.

## Failure handling

All DDL goes through a job table with states `pending → applying → applied | failed`. Failures leave a clear record; a reconciliation job compares the catalog with `information_schema` (as platform role) and reports drift (objects present but unregistered, registered but missing).
