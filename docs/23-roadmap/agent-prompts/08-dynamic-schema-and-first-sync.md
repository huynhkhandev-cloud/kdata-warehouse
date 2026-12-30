# Prompt 08 - Backend: dynamic source schema, dataset registry, first sync

Read `00-shared-context.md`, ADR-039, ADR-040, ADR-041 and **ADR-043** (the spec for this task), plus existing `data_sources`, `catalog`, `warehouse`, `pipelines` modules. Blood backend, same conventions and gates as prompts 01-05 (typecheck:api, lint:api, test:unit, secrets:check, Husky hook, never push, never `--no-verify`, one commit per phase).

Deliver:
1. Migration + repositories for `source_objects`, `source_object_columns`, `schema_versions`, rejects table, and the `catalog` dataset registry (layer, schema, table, origin, columns). Backfill: register existing bronze tables landed so far.
2. Discovery returns objects and columns for every connector. Google Sheets: list spreadsheets and tabs, `preview` returns the first 100 raw rows (no header assumption). Ad platforms: accounts and preset reports with their fields.
3. Endpoints: `PUT .../sources/{id}/objects` (select objects, header row, column mapping: include, target_name, type, sensitive), `POST .../sources/{id}/objects:confirm` (save version, create tables, enqueue first sync, return run id), `GET .../sources/{id}/objects` (current mapping + status + drift flags), `GET .../datasets` now returns the registry with `layer`/`origin`. Keep old dataset detail/rows endpoints working. Update `docs/13-backend/api-reference.md`.
4. Typed loader: parse by `type_name`, send unparsable rows to rejects with reason, apply drift rules from ADR-043, rename target column = metadata + ALTER via the platform builder.
5. Registry hook: `create_tenant_table` callers (source landing and pipeline outputs) register automatically. Gold output node accepts `kind` (dim | fact | mart), grain and keys and registers accordingly. Add Silver node ops if missing: trim, cast, dedupe by key, null rule, filter, rename; Gold ops: join, aggregate, calculated column, surrogate key.
6. Tests: mapping with header row 3, skipped/renamed/retyped columns, drift matrix, rejects, source never written (fake connector), cross-tenant isolation for new tables, first sync end to end on the fake connector.
Report what ran, what is faked, and which migrations the human must apply.
