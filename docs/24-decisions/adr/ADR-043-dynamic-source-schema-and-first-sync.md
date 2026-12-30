# ADR-043: Dynamic source schema, table selection and first sync

Status: Proposed. Builds on ADR-039 (catalog), ADR-040 (schemas and tenant_id + RLS), ADR-041 (pipeline graph).

## Context

Today a connected source lands rows in `bronzes` but nothing registers the tables, users cannot choose which tables to bring in, and Google Sheets and ad platforms have no mapping step. A sheet is free-form: the header row can be anywhere, columns need renaming and typing, and the original sheet must never be changed.

## Decision

### 1. Flow after connect
Connect -> **discover** (tables, sheets or report presets) -> user **selects** objects -> for Sheets and ad platforms a **mapping step** -> **first sync runs automatically** (creates the tables and loads the first data) -> later runs happen only through published pipelines and schedules.

- PostgreSQL and Firebase: select tables or collections; columns come from discovery; optional rename and type override per column.
- Google Sheets: pick spreadsheet and tab, show a preview grid (first 100 rows), user picks the header row, then per column: include or skip, display name, type (text, integer, decimal, boolean, date, timestamp). Rows above the header are ignored.
- Ad platforms: pick account and a preset report (or fields and breakdowns), same per-column rename and type step.
- Nothing is ever written back to the source.

### 2. Dynamic schema store (`applications`)
- `source_objects`: `tenant_id, source_id, object_id, selected, header_row, status, bronze_table, last_sync_at`.
- `source_object_columns`: `tenant_id, source_id, object_id, position, source_name, target_name, type_name, included, nullable, sensitive`. `source_name` is the identity in the source; `target_name` is the user-chosen name and the only name used in Postgres.
- `schema_versions`: each saved mapping is a new immutable version. Changing the mapping creates a new version, never edits one in place.
- Drift handling on every sync: new source column -> added as nullable, flagged "new"; removed column -> kept in the table and filled with NULL, flagged; type no longer parses -> row goes to a rejects table with the reason, the sync is not failed as a whole. Renaming a target column is a metadata change plus `ALTER TABLE ... RENAME COLUMN` done by the platform builder.
- Identifiers are validated with the existing `is_valid_pg_ident`; DDL runs only through the platform builder (`create_tenant_table`), never from tenant SQL.

### 3. Bronze, dataset registry
- Bronze keeps the raw values as text plus the lineage columns, using the user's `target_name` and `type_name` for typed columns where parsing succeeds.
- Every table created in `bronzes`, `silvers` or `golds` is **registered** in a `catalog` dataset registry row (`layer`, `schema`, `table`, `origin` = source or pipeline node, `source_id`/`pipeline_id`, columns). Registering is automatic; users cannot create datasets by hand. `GET /v1/workspaces/{id}/datasets` returns the registry with `layer` and `origin`, and the existing detail, rows and rename-column endpoints keep working against it.

### 4. First sync
`POST .../sources/{id}/objects:confirm` saves the mapping version, creates the tables, then enqueues a one-off import run (the same job used by pipelines). The response returns the run id; the UI polls it and shows rows per table. A failed first sync leaves the mapping saved and the source in `needs_attention` with a plain reason.

### 5. Modeling by pipeline
A pipeline graph decides layers: a Source-table node reads a bronze table; Silver nodes clean (trim, cast, dedupe by key, null rules, filter, rename); Gold nodes model (join, aggregate, calculated column, surrogate key, SCD2 for dimensions). The Gold output node declares `kind` = `dim` or `fact` (or `mart`), grain and keys, and registers the result in the dataset registry as a gold dataset. Outputs are created by the platform builder only, with `tenant_id` first in every key and index (ADR-040).

## Consequences
- One registry makes Datasets, lineage, the MCP tools and metrics all read the same list.
- Mapping is versioned, so a bad mapping can be rolled back and old runs stay reproducible.
- Cost: a schema-drift matrix to test, and a type-parsing layer with reject handling.

## Release gates
Cross-tenant test for registry and rejects tables; mapping never mutates the source (fake connector asserts read-only calls); drift cases (added, removed, retyped, renamed column) have tests.
