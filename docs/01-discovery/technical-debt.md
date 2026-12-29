# DAT Technical Debt and Hygiene Findings

Recorded so the new design avoids repeating them. Not a criticism of DAT's delivery constraints.

| # | Finding **[V]** | Risk | New-platform countermeasure |
|---|---|---|---|
| 1 | Setup guides contain example connection strings with password-shaped values and CLI commands that set secrets by value | Copy-paste of weak secrets; secrets in shell history | Secrets entered only through the secrets API/UI; docs never show values |
| 2 | CI uses long-lived service-principal secrets (`AZURE_CLIENT_SECRET`, SQL admin password) | Credential sprawl | No cloud credentials in CI; short-lived tokens only |
| 3 | Tenant-style values hardcoded in code (default storage account `datgroupdwstore`, allowed CDC database list) | Not reusable; silent wrong default | All such values are tenant/connection configuration with no default |
| 4 | Business logic embedded in 1,000–2,000-line Python files (`dat_api_to_bronze.py` 2,264, `pbix_finance_transforms.py` 1,701) | Hard to test and review | Transformation contract with declarative options; small modules ([22-development-standards](../22-development-standards/folder-organization-and-ownership.md)) |
| 5 | Pipeline behaviour controlled by large parameter bags (24+ parameters on `Bronze_to_Silver_Pipeline`) | Error-prone, opaque | Typed, versioned pipeline and task definitions with validation |
| 6 | Watermarks chosen by column name; the study showed several were wrong | Silent data loss on incremental loads | Watermark proposal requires change-coverage evidence |
| 7 | Orchestration state spread across ADF, Databricks and the API | Hard recovery (hence `SubmissionUnknown` machinery) | One state store, one executor model |
| 8 | Generated artifacts and caches in the repo tree (`dist`, `node_modules`, `__pycache__`, large export files, session transcript of 165 MB at repo root) | Noise, accidental data exposure | Repository hygiene rules, ignore lists, no data files in git |
| 9 | Config seeded by about 60 ad-hoc `seed:*` scripts | Drift between environments | Configuration as versioned definitions through the API |
| 10 | Power BI as the BI front end, with a custom PBIR generator | Tool lock-in; large generator surface | Native canvas and dashboard schema |
| 11 | Mixed Vietnamese/English operational documents | Onboarding friction | `/docs` is English; UI is localizable |

## Debt in this repository

Findings about the new platform itself, recorded so they are paid on purpose. Source: the code and checks on `develop`.

| # | Finding | Risk | Plan |
|---|---|---|---|
| N1 | Application use cases call repository functions in the same package, so the compiler does not isolate the application layer from persistence | Layering rule depends on review, not tooling | Turn repositories into `service` ports with Postgres and in-memory layers ([implementation status](../23-roadmap/implementation-status.md)) |
| N2 | Some routes of one module are registered outside it, in `cmd/kdata/bootstrap` (dataset delete, column add and drop, billing, usage, payments) | A module does not own its full API; route-id ranges are shared (`GET /v1/workspaces` and `GET /v1/admin/workspaces` both use id 804) | Move each route set into its module and keep one id range per module ([api-reference](../13-backend/api-reference.md)) |
| N3 | Lists are read whole and then sliced for `limit` and `offset` | Cost grows with list size | Push paging into SQL before lists grow past the current per-workspace sizes |
| N4 | Rows are stored as JSON text cells with no query engine | Metrics scan every row; no typed comparisons | Replace with typed storage and a query gateway (see [tenant isolation](../06-warehouse/tenant-isolation.md) for the target storage rules) |
| N5 | Payment webhook signature scheme and payload are assumptions, not checked against SePay | A real provider may not verify | Check against the provider contract before enabling payments |
| N6 | Adapters for Postmark, Cloudflare, generic HTTP and the AI provider are tested against stubs only | Real calls unverified | One real call per adapter with a test account |
| N7 | A public name that resolves to a private address is not caught by the endpoint check | SSRF path for `http_json` sources | Resolve and check the address at connect time |
| N8 | `/app` is a temporary UI; `tsc -b` reports two errors in the landing feature files owned by another contributor (missing `theme` and `copy` props) | Typecheck is red until fixed | Fix in the landing change before merge |
| N9 | Two contributors edit `app/src/app/app.tsx`; one overwrote the other during development | Lost work | Agree on a single owner for the router file |
| N10 | Blood is pre-alpha; its crypto and TLS are documented as unaudited | Security of sealed secrets and outbound calls | Track upstream; isolate behind ports so the implementation can be replaced |
