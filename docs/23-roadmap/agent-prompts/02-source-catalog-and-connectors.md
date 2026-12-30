# Prompt 02 - Source catalog, PostgreSQL and Google Sheets connectors (backend). Needs prompt 01 merged.

Read `00-shared-context.md`, ADR-039, `source-catalog.md`, `connector-framework.md`.

Deliver in `api/modules/data_sources`:
1. Catalog model: connector id, version, connection method (`oauth|form|service_account_upload|upload`), JSON-Schema-like config definition, secret field list, capabilities, extraction strategies. `GET /v1/connectors` lists the catalog (no secrets). Replace the `SourceKind` free `endpoint` with `connector_id + validated config`; keep the existing `postgres`, `csv`, `http_json` sources working (migrate them to catalog entries without data loss; add a migration).
2. Connector contract as a Blood `service` with a `layer` per connector: `validate_config`, `test_connection` (15 s limit), `discover` (schemas/tables or tabs), `preview` (first 50 rows), `extract`. Error classification: transient, rate_limited, auth, config, source_schema_changed, fatal, with plain-language messages.
3. PostgreSQL connector: form config, SSL default on, SSRF deny-list (loopback, link-local, private ranges, platform hosts), read-only enforcement (`SET TRANSACTION READ ONLY`), discovery, type mapping to platform types, full and incremental(watermark) extraction, `COPY`-style bulk load into `bronzes` via the tenant gateway from prompt 01 (add `_batch_id,_source_id,_ingested_at,_op`; append-only).
4. OAuth module `oauth` (new package) with provider interface: authorize URL with state + PKCE, callback, token exchange, sealed refresh/access tokens, automatic refresh, `needs_attention` status on failure, notification to owner. Endpoints: `POST /v1/workspaces/{id}/data-sources/oauth/start`, `GET /v1/oauth/{provider}/callback`. Provider client behind an interface; tests use a fake. Provider client id/secret come from env, never the repo.
5. Google Sheets connector (oauth): read-only scopes, list spreadsheets via a picker-friendly endpoint, tabs, header row detection, type inference with a warning list, full extraction, quota-aware throttling.
6. Import orchestration: choose objects -> create bronze table -> run import -> status; reuse the existing imports endpoints and states.
7. Source status model `connected -> needs_attention -> disabled`; pipelines referencing a `needs_attention` source pause.
8. Tests: unit per connector with fakes, SSRF cases, secret never in any response/log/audit, tenant isolation of landed rows.
Docs: api-reference, data-dictionary, connector docs.

Out of scope: Firebase, ad platforms, any UI.
