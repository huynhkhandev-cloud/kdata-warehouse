# Data Workspace: Database Explorer and SQL Workspace

## Database explorer (QUERY-FR-001)

Browsing is served from the **platform catalog**, not by querying `pg_catalog` on behalf of the user. The catalog is synchronized from the schema manager at every dataset change and by a periodic drift check ([schema-management](../06-warehouse/schema-management.md)).

| Element | Source |
|---|---|
| Layers and datasets visible | Catalog filtered by `warehouse:browse:<layer>` and resource grants |
| Columns, types, nullability, key | `warehouse.dataset_column` |
| Row count, size, last updated, freshness | `dataset_version` (materialization stats) |
| Indexes | Shown only to users with `schema:manage` |
| Owner, tags, certification | Metadata module |
| Lineage panel | [lineage](../08-metadata-and-governance/metadata-catalog-and-lineage.md) |
| Data preview | Gateway call `SELECT * FROM … LIMIT 100`, like any query |
| Profile | Scheduled/on-demand profiling task (null ratio, distinct estimate, min/max, top values) stored in metadata; sensitive-tagged columns are not sampled |

## SQL workspace (QUERY-FR-002)

| Feature | Design |
|---|---|
| Editor | Browser code editor component (CodeMirror 6 is the candidate; selection after a prototype) with PostgreSQL dialect highlighting |
| Autocomplete | From the catalog the user may see: schemas, tables, columns, types; function list from a static allow-list; **never** from a live `pg_catalog` read |
| Execution | `POST /query/executions` returns an execution id; results are polled or streamed (SSE) |
| Cancellation | `DELETE /query/executions/{id}`; wired to gateway cancel |
| Parameters | `:name` placeholders become bound parameters; typed inputs in the UI |
| Result grid | Virtualized table over the spooled result; sort/filter client-side on the loaded page; server-side paging beyond |
| Column formatting | Per-type formatting; copy; export through the export API |
| Saved queries | Owner, name, description, parameters, folder; sharing via resource grants |
| History | Per user; searchable; re-run; shows status, rows, duration |
| Plan info | `EXPLAIN` (no `ANALYZE`) available to users with the permission, because `ANALYZE` executes the query |
| Errors | PostgreSQL error classes mapped to friendly messages; internal details are stripped (no host names, role names or paths) |
| Dataset metadata | Side panel for the selected table |

## Boundaries

- No DDL or DML is available in this editor. Creating datasets is done through models in pipelines ([transformation](../05-data-platform/execution-and-transformation.md)). A future "scratch tables" feature would use the `scratch` schema through the schema manager.
- The workspace never shows data the explorer would hide: both read the same catalog and gateway.

## Data export (permission `data:export`)

Asynchronous job: gateway executes with a higher row cap, streams to CSV/Parquet in the file store under the user's quota, notifies on completion, file auto-expires (default 7 days **[R]**), download requires the same authorization as any file ([file-storage](../17-storage-and-messaging/file-storage.md)). Export events are audited and metered.
