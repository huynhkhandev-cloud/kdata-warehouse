# API Reference

> Status: **generated from the code on `develop`** (route tables and body structs read from `api/modules/*/presentation` and `api/cmd/kdata/bootstrap`). It lists what is implemented now. Design-level contracts for the commercial module stay in [api-contracts](../26-saas-commercial/07-technical-design/api-contracts.md). Error shape and codes: [error-codes](error-codes.md). Configuration: [configuration](configuration.md).

## Conventions

| Topic | Rule |
|---|---|
| Base path | every route starts with `/v1` |
| Format | JSON request and response bodies (CSV upload takes the raw CSV text) |
| Authentication | `Authorization: Bearer <token>` from `POST /v1/auth/login`; the payment webhook uses an HMAC signature instead |
| Workspace scope | routes with `{id}` act inside that workspace; the caller needs a role that allows the action ([roles](#roles)) |
| Errors | `{ "code": "...", "message": "..." }` ([error-codes](error-codes.md)) |
| Pagination | list routes accept `limit` and `offset` query parameters; the default limit is shown per body struct below (50 unless stated) |
| Idempotency | `Idempotency-Key` header is required to start a pipeline run and is used by email sends, imports and AI drafts so a retry never repeats work |
| Route ids | each module owns a numeric range used by the router (`owns_route`); see the id column |

## Roles

| Role | View | Edit content | Manage members | Update workspace | Billing | Delete workspace |
|---|---|---|---|---|---|---|
| owner | yes | yes | yes | yes | yes | yes |
| admin | yes | yes | yes | yes | no | no |
| editor | yes | yes | no | no | no | no |
| viewer | yes | no | no | no | no | no |

Source: `workspace_permission_policy.blood`. Platform operators (`/v1/admin/*`) are a separate grant made with `kdata grant-operator <user_id>`.


## Identity — sessions and profile

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/auth/register` | 100 |
| POST | `/v1/auth/login` | 101 |
| POST | `/v1/auth/logout` | 102 |
| GET | `/v1/me` | 103 |
| POST | `/v1/me/password` | 104 |
| POST | `/v1/auth/logout-all` | 105 |
| GET | `/v1/me/sessions` | 106 |
| DELETE | `/v1/me/sessions/{session}` | 107 |
| PUT | `/v1/me` | 108 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `RegisterRequestBody` | `email: str, password: str, display_name: str` |
| `LoginRequestBody` | `email: str, password: str` |
| `UserResponseBody` | `id: str, email: str, display_name: str` |
| `LoginResponseBody` | `token: str, user_id: str` |
| `ChangePasswordBody` | `current_password: str, new_password: str` |
| `SessionLine` | `id: str, created_at: str, expires_at: str` |
| `SessionListBody` | `sessions: Vec<SessionLine>` |
| `UpdateProfileBody` | `display_name: str` |

## Workspaces — tenants and members

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces` | 200 |
| POST | `/v1/workspaces/{id}/members` | 202 |
| GET | `/v1/workspaces/{id}/members` | 203 |
| PUT | `/v1/workspaces/{id}/members/{user}` | 204 |
| DELETE | `/v1/workspaces/{id}/members/{user}` | 205 |
| PUT | `/v1/workspaces/{id}` | 206 |
| DELETE | `/v1/workspaces/{id}` | 207 |
| POST | `/v1/workspaces/{id}/transfer-ownership` | 208 |
| GET | `/v1/workspaces/{id}` | 209 |
| POST | `/v1/workspaces/{id}/restore` | 210 |
| GET | `/v1/workspaces` | 804 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `CreateWorkspaceBody` | `name: str, slug: str` |
| `WorkspaceBody` | `id: str, name: str, slug: str, status: str` |
| `WorkspaceListBody` | `workspaces: Vec<WorkspaceBody>` |
| `AddMemberBody` | `user_id: str, role: str` |
| `ChangeRoleBody` | `role: str` |
| `MemberBody` | `user_id: str, role: str, display_name: str, email: str` |
| `MemberListBody` | `members: Vec<MemberBody>` |
| `RenameBody` | `name: str` |
| `TransferBody` | `user_id: str` |
| `WorkspaceDetailBody` | `id: str, name: str, slug: str, status: str, role: str` |

## Catalog — datasets and columns

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/datasets` | 700 |
| GET | `/v1/workspaces/{id}/datasets` | 701 |
| GET | `/v1/workspaces/{id}/datasets/{dataset}` | 702 |
| PUT | `/v1/workspaces/{id}/datasets/{dataset}` | 703 |
| PUT | `/v1/workspaces/{id}/datasets/{dataset}/columns/{column}` | 704 |
| DELETE | `/v1/workspaces/{id}/datasets/{dataset}` | 1203 |
| POST | `/v1/workspaces/{id}/datasets/{dataset}/columns` | 1213 |
| DELETE | `/v1/workspaces/{id}/datasets/{dataset}/columns/{column}` | 1214 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `ColumnBody` | `name: str, type_name: str, sensitive: bool` |
| `DefineDatasetBody` | `name: str, description: str, columns: Vec<ColumnBody>` |
| `DatasetBody` | `id: str, name: str, description: str` |
| `DatasetListBody` | `datasets: Vec<DatasetBody>` |
| `DatasetCreatedBody` | `id: str` |
| `PageQuery` | `limit: i64 = 50, offset: i64 = 0` |
| `UpdateDatasetBody` | `name: str, description: str` |
| `RenameColumnBody` | `name: str` |
| `ColumnLine` | `name: str, type_name: str, sensitive: bool` |
| `DatasetDetailBody` | `id: str, name: str, description: str, columns: Vec<ColumnLine>` |
| `AddColumnBody` | `name: str, type_name: str, sensitive: bool` |

## Warehouse — rows and CSV load

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/datasets/{dataset}/rows` | 1000 |
| GET | `/v1/workspaces/{id}/datasets/{dataset}/rows` | 1001 |
| POST | `/v1/workspaces/{id}/datasets/{dataset}/csv` | 1002 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `RowBody` | `cells: Vec<str>` |
| `LoadRowsBody` | `rows: Vec<RowBody>` |
| `LoadedBody` | `loaded: u64` |
| `RowsQuery` | `limit: i64 = 100, offset: i64 = 0` |
| `RowsBody` | `rows: Vec<RowBody>, total: i64` |

## Analytics — metrics and dashboards

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/metrics` | 1300 |
| GET | `/v1/workspaces/{id}/metrics` | 1301 |
| GET | `/v1/workspaces/{id}/metrics/{metric}/value` | 1302 |
| GET | `/v1/workspaces/{id}/metrics/{metric}/by/{column}` | 1303 |
| POST | `/v1/workspaces/{id}/dashboards` | 1304 |
| GET | `/v1/workspaces/{id}/dashboards` | 1305 |
| GET | `/v1/workspaces/{id}/dashboards/{dashboard}` | 1306 |
| DELETE | `/v1/workspaces/{id}/dashboards/{dashboard}` | 1307 |
| DELETE | `/v1/workspaces/{id}/metrics/{metric}` | 1308 |
| PUT | `/v1/workspaces/{id}/metrics/{metric}` | 1309 |
| PUT | `/v1/workspaces/{id}/metrics/{metric}/definition` | 1310 |
| PUT | `/v1/workspaces/{id}/dashboards/{dashboard}` | 1311 |
| GET | `/v1/workspaces/{id}/metrics/{metric}` | 1312 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `DefineMetricBody` | `name: str, dataset_id: str, aggregation: str, column: str, filter_column: str, filter_value: str` |
| `MetricBody` | `id: str, name: str, dataset_id: str, aggregation: str` |
| `MetricDefinitionBody` | `id: str, name: str, dataset_id: str, aggregation: str, column: str, filter_column: str, filter_value: str` |
| `MetricListBody` | `metrics: Vec<MetricBody>` |
| `MetricCreatedBody` | `id: str` |
| `GroupBody` | `group: str, value: str` |
| `BreakdownBody` | `groups: Vec<GroupBody>` |
| `CreateDashboardBody` | `name: str, metric_ids: Vec<str>` |
| `DashboardLine` | `id: str, name: str` |
| `DashboardListBody` | `dashboards: Vec<DashboardLine>` |
| `DashboardValueLine` | `metric_id: str, metric_name: str, value: str` |
| `DashboardViewBody` | `id: str, name: str, values: Vec<DashboardValueLine>` |
| `MetricValueBody` | `value: str` |
| `PageQuery` | `limit: i64 = 50, offset: i64 = 0` |
| `RenameMetricBody` | `name: str` |
| `RedefineMetricBody` | `aggregation: str, column: str, filter_column: str, filter_value: str` |

## Data sources — external sources and imports

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/data-sources` | 500 |
| GET | `/v1/workspaces/{id}/data-sources` | 501 |
| POST | `/v1/workspaces/{id}/data-sources/{source}/imports` | 502 |
| GET | `/v1/workspaces/{id}/data-sources/{source}/imports/{import}` | 503 |
| DELETE | `/v1/workspaces/{id}/data-sources/{source}` | 504 |
| GET | `/v1/workspaces/{id}/data-sources/{source}/imports` | 505 |
| PUT | `/v1/workspaces/{id}/data-sources/{source}/secret` | 506 |
| PUT | `/v1/workspaces/{id}/data-sources/{source}` | 507 |
| GET | `/v1/connectors` | 508 |
| POST | `/v1/workspaces/{id}/data-sources/catalog` | 509 |
| POST | `/v1/workspaces/{id}/data-sources/{source}/test` | 510 |
| GET | `/v1/workspaces/{id}/data-sources/{source}/discover` | 511 |
| POST | `/v1/workspaces/{id}/data-sources/{source}/preview` | 512 |
| POST | `/v1/workspaces/{id}/data-sources/{source}/options` | 516 |
| PUT | `/v1/workspaces/{id}/data-sources/{source}/objects` | 517 |
| GET | `/v1/workspaces/{id}/data-sources/{source}/objects` | 518 |
| POST | `/v1/workspaces/{id}/data-sources/{source}/objects/{object}/confirm` | 519 |
| GET | `/v1/workspaces/{id}/warehouse-tables` | 705 |

Notes: `confirm` (519) returns `new_columns`, the source columns missing from the saved mapping (also stored on `source_objects.new_columns` and returned by 518); they are reported, never loaded silently. Running a pipeline graph computes real data: each node compiles to SQL over the loaded bronze tables (filter, rename, cast, dedupe, join, aggregate), and every `model.dim|fact|mart` (and legacy `model.table`) output is rebuilt in `golds` through the tenant gateway (delete then insert, with a `_row` key) and registered in `catalog.warehouse_tables` with its real columns and `row_count`. Per-node `rows_out` is real; a node that cannot run (for example `source_not_loaded`, `column_missing:<name>`) is `failed`, its downstream nodes are `skipped`, and the run is `failed`. `transform.sql` is not executed yet.
| GET | `/v1/workspaces/{id}/data-sources/catalog` | 513 |
| POST | `/v1/workspaces/{id}/data-sources/{source}/land-bronze` | 514 |
| GET | `/v1/connectors/ad-presets` | 515 |

## OAuth connections (data sources)

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/data-sources/oauth/start` | 1500 |
| GET | `/v1/oauth/{provider}/callback` | 1501 |
| GET | `/v1/workspaces/{id}/oauth/connections` | 1502 |
| DELETE | `/v1/workspaces/{id}/oauth/connections/{connection}` | 1503 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `RegisterSourceBody` | `name: str, kind: str, endpoint: str, secret: str` |
| `SourceBody` | `id: str, name: str, kind: str, endpoint: str, status: str` |
| `SourceListBody` | `data_sources: Vec<SourceBody>` |
| `ImportLineBody` | `id: str, dataset_id: str, state: str, rows_loaded: i64, error_code: str` |
| `ImportListBody` | `imports: Vec<ImportLineBody>` |
| `UpdateSourceBody` | `name: str, endpoint: str` |
| `RotateSecretBody` | `secret: str` |
| `ImportRequestBody` | `dataset_id: str` |
| `ImportStatusBody` | `id: str, state: str, rows_loaded: i64, error_code: str` |
| `SourceCreatedBody` | `id: str` |
| `SourcePageQuery` | `limit: i64 = 50, offset: i64 = 0` |

## Pipelines — copy pipelines, runs, schedules

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/pipelines` | 600 |
| POST | `/v1/workspaces/{id}/pipelines/{pipeline}/runs` | 601 |
| PUT | `/v1/workspaces/{id}/pipelines/{pipeline}/copy-step` | 602 |
| PUT | `/v1/workspaces/{id}/pipelines/{pipeline}/schedule` | 603 |
| GET | `/v1/workspaces/{id}/pipelines` | 604 |
| GET | `/v1/workspaces/{id}/pipelines/{pipeline}/runs` | 605 |
| GET | `/v1/workspaces/{id}/runs/{run}` | 606 |
| DELETE | `/v1/workspaces/{id}/pipelines/{pipeline}` | 607 |
| GET | `/v1/workspaces/{id}/pipelines/{pipeline}` | 608 |
| PUT | `/v1/workspaces/{id}/pipelines/{pipeline}` | 609 |
| POST | `/v1/workspaces/{id}/runs/{run}/cancel` | 610 |
| GET | `/v1/workspaces/{id}/runs/{run}/events` | 611 |
| GET | `/v1/pipelines/node-types` | 612 |
| PUT | `/v1/workspaces/{id}/pipelines/{pipeline}/draft` | 613 |
| GET | `/v1/workspaces/{id}/pipelines/{pipeline}/draft` | 614 |
| POST | `/v1/workspaces/{id}/pipelines/{pipeline}/validate` | 615 |
| POST | `/v1/workspaces/{id}/pipelines/{pipeline}/publish` | 616 |
| POST | `/v1/workspaces/{id}/pipelines/{pipeline}/dry-run` | 617 |
| GET | `/v1/workspaces/{id}/pipelines/{pipeline}/versions` | 618 |
| PUT | `/v1/workspaces/{id}/pipelines/{pipeline}/cron-schedule` | 619 |
| POST | `/v1/workspaces/{id}/pipelines/{pipeline}/webhook` | 620 |
| GET | `/v1/workspaces/{id}/runs/{run}/nodes` | 621 |
| POST | `/v1/workspaces/{id}/pipelines/{pipeline}/graph-runs` | 622 |

## MCP server & agent access (ADR-042)

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/mcp` | 1600 |
| POST | `/v1/workspaces/{id}/agent-tokens` | 1601 |
| GET | `/v1/workspaces/{id}/agent-tokens` | 1602 |
| DELETE | `/v1/workspaces/{id}/agent-tokens/{token}` | 1603 |
| GET | `/v1/workspaces/{id}/agent-proposals` | 1604 |
| POST | `/v1/workspaces/{id}/agent-proposals/{proposal}/approve` | 1605 |
| POST | `/v1/workspaces/{id}/agent-proposals/{proposal}/reject` | 1606 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `CreatePipelineBody` | `name: str, source_id: str` |
| `RenamePipelineBody` | `name: str` |
| `CopyStepBody` | `source_dataset_id: str, target_dataset_id: str` |
| `ScheduleBody` | `interval_seconds: i64, enabled: bool` |
| `PipelineLine` | `id: str, name: str, source_id: str, schedule_seconds: i64, schedule_enabled: bool` |
| `PipelineListBody` | `pipelines: Vec<PipelineLine>` |
| `RunLine` | `id: str, state: str, created_at: str, failure_reason: str, rows_copied: i64` |
| `RunListBody` | `runs: Vec<RunLine>` |
| `RunStateBody` | `id: str, pipeline_id: str, state: str, failure_reason: str, rows_copied: i64` |
| `IdBody` | `id: str` |
| `PipelineDetailBody` | `id: str, name: str, source_id: str, schedule_seconds: i64, schedule_enabled: bool, copy_source_dataset_id: str, copy_target_dataset_id: str` |
| `RunsQuery` | `limit: i64 = 50, offset: i64 = 0` |
| `RunEventLine` | `message: str, occurred_at: str` |
| `RunEventsBody` | `events: Vec<RunEventLine>` |

## Email — provider, templates, deliveries

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/emails` | 900 |
| PUT | `/v1/workspaces/{id}/email-provider` | 901 |
| PUT | `/v1/workspaces/{id}/email-provider/http` | 902 |
| GET | `/v1/workspaces/{id}/emails` | 903 |
| PUT | `/v1/workspaces/{id}/email-templates/{key}` | 904 |
| GET | `/v1/workspaces/{id}/email-templates/{key}` | 905 |
| GET | `/v1/workspaces/{id}/email-provider` | 906 |
| PUT | `/v1/workspaces/{id}/email-provider/cloudflare` | 907 |
| DELETE | `/v1/workspaces/{id}/email-templates/{key}` | 908 |
| DELETE | `/v1/workspaces/{id}/email-provider` | 909 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `VariableBody` | `name: str, value: str` |
| `SendEmailBody` | `template_key: str, recipient: str, variables: Vec<VariableBody>` |
| `DeliveriesQuery` | `limit: i64 = 50, offset: i64 = 0` |
| `ConfigureProviderBody` | `from_address: str, server_token: str` |
| `ConfigureCloudflareBody` | `from_address: str, account_id: str, token: str` |
| `ConfigureHttpProviderBody` | `from_address: str, endpoint: str, token: str` |
| `DeliveryAcceptedBody` | `id: str` |
| `ProviderViewBody` | `configured: bool, provider_kind: str, from_address: str, endpoint: str` |
| `TemplateBody` | `subject: str, html: str, text: str` |
| `DeliveryLine` | `id: str, recipient: str, subject: str, state: str, created_at: str` |
| `DeliveryListBody` | `deliveries: Vec<DeliveryLine>` |

## AI — email template drafts

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/workspaces/{id}/ai/email-template-drafts` | 1400 |
| GET | `/v1/workspaces/{id}/ai/email-template-drafts/{draft}` | 1401 |
| POST | `/v1/workspaces/{id}/ai/email-template-drafts/{draft}/accept` | 1402 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `DraftRequestBody` | `brief: str` |
| `AcceptDraftBody` | `template_key: str` |
| `DraftAcceptedBody` | `id: str` |
| `DraftStatusBody` | `id: str, state: str, subject: str, html_body: str, text_body: str, tokens_used: i64, error_code: str` |

## Billing, entitlements and usage

| Method | Path | Route id |
|---|---|---|
| POST | `/v1/webhooks/payments` | 1200 |
| GET | `/v1/workspaces/{id}/payments` | 1201 |
| GET | `/v1/workspaces/{id}/usage` | 1202 |
| GET | `/v1/plans` | 1204 |
| GET | `/v1/workspaces/{id}/subscription` | 1205 |
| POST | `/v1/workspaces/{id}/subscription/cancel` | 1206 |
| POST | `/v1/workspaces/{id}/subscription/resume` | 1207 |
| GET | `/v1/email/provider-types` | 1208 |
| GET | `/v1/workspaces/{id}/entitlements` | 1209 |
| GET | `/v1/workspaces/{id}/usage/history` | 1210 |
| POST | `/v1/workspaces/{id}/entitlements/check` | 1211 |
| GET | `/v1/workspaces/{id}/entitlements/explain` | 1212 |
| GET | `/v1/workspaces/{id}/usage/events` | 1215 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `PlanDimensionLine` | `key: str, kind: str, enabled: bool, limit_value: i64, period_seconds: i64` |
| `PlanLine` | `plan_key: str, name: str, version: i64, dimensions: Vec<PlanDimensionLine>` |
| `PlanListBody` | `plans: Vec<PlanLine>` |
| `SubscriptionBody` | `plan_key: str, plan_name: str, version: i64, state: str, started_at: str, period_end: str` |
| `ProviderTypeLine` | `kind: str, label: str, configure_path: str, fields: Vec<str>` |
| `ProviderTypeListBody` | `provider_types: Vec<ProviderTypeLine>` |
| `EntitlementsBody` | `plan_key: str, entitlements: Vec<PlanDimensionLine>` |
| `EntitlementCheckBody` | `key: str` |
| `EntitlementCheckResult` | `key: str, known: bool, allowed: bool, kind: str, limit_value: i64, remaining: i64` |
| `ExplainQuery` | `key: str = ""` |
| `EntitlementExplanation` | `key: str, plan_key: str, allowed: bool, reason: str` |
| `UsageLine` | `dimension_key: str, allowance: i64, consumed: i64, reserved: i64, resets_at: str` |
| `UsageBody` | `plan_key: str, usage: Vec<UsageLine>` |
| `UsageHistoryQuery` | `limit: i64 = 50, offset: i64 = 0` |
| `UsageHistoryLine` | `dimension_key: str, allowance: i64, consumed: i64, reserved: i64, period_start: str, period_end: str` |
| `UsageHistoryBody` | `history: Vec<UsageHistoryLine>` |
| `UsageEventLine` | `dimension_key: str, quantity: i64, occurred_at: str` |
| `UsageEventsBody` | `events: Vec<UsageEventLine>` |
| `PaymentLine` | `transaction_id: str, plan_key: str, amount_minor: i64, received_at: str` |
| `PaymentHistoryBody` | `payments: Vec<PaymentLine>` |
| `PaymentWebhookBody` | `transaction_id: str, workspace_id: str, plan_key: str, amount_minor: i64,` |
| `PaymentAck` | `status: str` |

## Platform administration (operators only)

| Method | Path | Route id |
|---|---|---|
| PUT | `/v1/admin/limits/{key}` | 800 |
| POST | `/v1/admin/workspaces/{id}/suspend` | 801 |
| POST | `/v1/admin/workspaces/{id}/reactivate` | 802 |
| PUT | `/v1/admin/users/{id}/limits/{key}` | 803 |
| GET | `/v1/admin/workspaces` | 804 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `SetLimitBody` | `value: i64` |
| `SuspendBody` | `reason: str` |
| `UserLimitBody` | `value: i64, reason: str` |
| `AdminWorkspaceLine` | `id: str, owner_id: str, name: str, slug: str, status: str` |
| `AdminWorkspaceListBody` | `workspaces: Vec<AdminWorkspaceLine>` |

## Audit

| Method | Path | Route id |
|---|---|---|
| GET | `/v1/workspaces/{id}/audit-events` | 1100 |

Bodies and query structs:

| Struct | Fields |
|---|---|
| `AuditQuery` | `limit: i64 = 100, offset: i64 = 0` |
| `AuditEventView` | `id: str, actor_id: str, action: str, target: str, detail: str, occurred_at: str` |
| `AuditListView` | `events: Vec<AuditEventView>` |

## Count

96 routes registered in total (96 `add` calls; `GET /v1/workspaces` and `GET /v1/admin/workspaces` share route id 804).
