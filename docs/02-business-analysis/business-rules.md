# Business Rules

| ID | Rule |
|---|---|
| BR-001 | A user has exactly one personal tenant. It cannot be deleted while the user exists and cannot be transferred. |
| BR-002 | An organization has at least one Owner at all times. The last Owner cannot be removed or demoted. |
| BR-003 | The subscription is owned by the tenant (billing account), not the user. Personal-tenant plans are individual; organization plans may be seat-based. |
| BR-004 | Entitlements are evaluated by the backend per request or per job start. A UI that hides a feature is not enforcement. |
| BR-005 | Exceeding a *hard* limit blocks the action with an explicit error naming the entitlement. Exceeding a *soft* limit warns and emits a usage-warning notification. |
| BR-006 | An account is never merged with another because email addresses match. Linking requires proof of both identities. |
| BR-007 | A pipeline run executes exactly one pipeline version. Publishing a new version never alters a run in progress. |
| BR-008 | A checkpoint is advanced only in the same database transaction that commits the data it describes. |
| BR-009 | A row absent from an incremental batch is not treated as deleted unless the source supplies a delete marker or a declared full snapshot of the scope. |
| BR-010 | A published metric cannot be edited in place. Editing creates a new version; deprecated metrics remain queryable and are flagged. |
| BR-011 | AI output is a draft. Saving or publishing requires an explicit user action and the permission for that action. |
| BR-012 | Payments are confirmed only by a verified server-side webhook or reconciliation record, never by a browser redirect. |
| BR-013 | A bank transfer whose amount differs from the invoice, or whose payment code is unknown, is never auto-applied. It enters manual review. |
| BR-014 | Customer data is not visible to platform staff by default. Access requires a justified, time-limited, audited grant. |
| BR-015 | Tenant deletion is a two-step, delayed process. Retention windows apply to audit and billing records. |
| BR-016 | Files and warehouse data of a suspended tenant are retained and unreadable by tenant users until reinstated. |

## Rules enforced in the running backend

The rules above are the target policy. The rules below are the ones the code on `develop` enforces today, with where. IDs continue the sequence; `Implemented` means a test or a database constraint backs it.

| ID | Rule | Enforced by |
|---|---|---|
| BR-017 | A password has at least 12 characters. | identity domain, 422 `invalid_password` |
| BR-018 | Ten failed sign-ins for one email within 15 minutes block sign-in for that email (429). Password change has its own counter for wrong current passwords. | `identity.login_failures`, `authenticate_user` |
| BR-019 | Changing the password or using "log out everywhere" ends every session of the user. | identity application |
| BR-020 | A workspace name has 1–120 characters; the slug is unique among live workspaces and never changes after creation. | `workspaces` CHECK and partial unique index |
| BR-021 | A user can own a limited number of workspaces (default 3). A soft-deleted workspace frees its slot; being a member never counts. | workspaces domain, `resource_limit_reached` 402 |
| BR-022 | Roles only add rights: owner everything; admin everything except deleting the workspace and billing; editor views and edits content; viewer only views. | `workspace_permission_policy` |
| BR-023 | The owner cannot be demoted or removed; ownership moves only by transfer to an existing member who has a free ownership slot, and the former owner becomes admin. | workspaces application |
| BR-024 | Deleting a workspace is soft. The owner can restore it within 30 days; after that the worker purges its data in one transaction per workspace and keeps member rows, billing, usage and audit records. | `restore`, `purge_expired_workspaces`, `PURGE_RETENTION_DAYS` |
| BR-025 | A suspended or deleted workspace answers 404 to its members on every module; queued runs and deliveries for it fail instead of running. | each module's authorization step |
| BR-026 | A dataset name is unique per workspace; a column name is unique per dataset; column types are text, integer, decimal, boolean, timestamp. | `catalog` unique indexes and CHECK |
| BR-027 | A column can be added or removed only while the dataset has no rows, and removal also needs no copy step or metric on it; a dataset keeps at least one column. | catalog handlers (`dataset_has_rows`, `only_column`) |
| BR-028 | A dataset cannot be deleted while a copy step, a metric or a queued import uses it. | `dataset_in_use` 409 |
| BR-029 | A CSV load has a header row, at most 1000 rows, and is all or nothing. | warehouse application |
| BR-030 | A `count` metric has no column; every other aggregation needs one. A metric has at most one equality filter. | `metric_column_rule` CHECK |
| BR-031 | A metric used by a dashboard cannot be deleted. A dashboard shows at most 24 metrics, all from its own workspace. | analytics application |
| BR-032 | Starting a pipeline run needs an `Idempotency-Key`; repeating the key returns the same run and reserves quota once. | `runs_idempotency_key`, `idempotency_key_required` 400 |
| BR-033 | A schedule repeats at least every 300 seconds and at most yearly, and runs with the quota and permissions of whoever set it. A missed slot is not caught up. | `schedules` CHECK, worker |
| BR-034 | Only a queued run can be cancelled; its reserved quota is released. A pipeline with runs cannot be deleted. | pipelines application |
| BR-035 | Credentials of data sources and email providers are stored sealed with the master key and are never returned by any read route. | `sealed_secret`, `KDATA_MASTER_KEY` |
| BR-036 | An `http_json` endpoint must be https and must not be a literal private, loopback or metadata address. | data_sources domain, 422 |
| BR-037 | A workspace has one enabled email provider; removing it makes the workspace send through the platform default. | `provider_configs_workspace_key` |
| BR-038 | An email send is idempotent per workspace and key, reserves quota before it is queued. | email application, `quotas.reservations` |
| BR-039 | A quota bucket never holds more consumed plus reserved than its allowance. | `bucket_never_overcommitted` CHECK |
| BR-040 | A payment is confirmed only by a signed server-side webhook; the transaction id makes retries harmless. A payment starts or extends a 30-day paid period; when it ends the worker moves the workspace to Free without lowering allowances below usage already consumed. | `payment_webhook`, `commercial.payments`, `downgrade_expired_subscriptions` |
| BR-041 | Only the owner can cancel or resume the subscription; cancelling keeps service until the paid period ends. | billing handlers |
| BR-042 | AI output is a draft; a person accepts it under a chosen template key, and output with unknown placeholders or active content is rejected. | ai application |
| BR-043 | Platform operators are a separate grant; operator actions (suspend, reactivate, limit overrides with a reason) are audited. | `platform_admin.operators`, `audit.events` |
