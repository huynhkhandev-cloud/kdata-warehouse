# Error Codes

> Status: **read from the code on `develop`** (`domain/errors/*.blood`, the `*_error_response` helpers and the bootstrap handlers). Routes: [api-reference](api-reference.md).

Every failure is JSON `{ "code": "<code>", "message": "<text>" }` built by `http.Response.error_json(status, code, message)`. Messages are generic on purpose (for example `catalog request failed`) so no internal detail leaks; clients branch on `code` and the HTTP status.

## Two shapes of code

| Shape | Modules | Meaning of `code` |
|---|---|---|
| Specific code per failure | identity, workspaces, and a few bootstrap handlers | one string per failure, listed below |
| One code per module | admin, ai, analytics, catalog, data sources, email, pipelines, warehouse | `admin_error`, `ai_error`, `analytics_error`, `catalog_error`, `data_source_error`, `email_error`, `pipeline_error`, `warehouse_error`; the HTTP status carries the detail |

## Identity

| Code | Status | Cause |
|---|---|---|
| `invalid_email` | 422 | email is malformed |
| `invalid_password` | 422 | password fails the policy (minimum 12 characters) |
| `invalid_display_name` | 422 | display name is empty or too long |
| `email_already_registered` | 409 | the email has an account |
| `invalid_credentials` | 401 | wrong email or password |
| `session_invalid` | 401 | missing, expired or revoked token |
| `account_disabled` | 403 | the user is disabled |
| `too_many_attempts` | 429 | repeated failed logins (counted in `identity.login_failures`) |
| `storage_unavailable` | 503 | database error |
| `internal_error` | 500 | unexpected failure |

## Workspaces

| Code | Status | Cause |
|---|---|---|
| `invalid_workspace_name` | 422 | name outside 1–120 characters |
| `invalid_workspace_slug` | 422 | slug is not a valid slug |
| `invalid_role` | 422 | role is not owner, admin, editor or viewer |
| `workspace_slug_taken` | 409 | another live workspace has the slug |
| `already_member` | 409 | the user is already a member |
| `resource_limit_reached` | 402 | the owner reached the workspace-count limit of the plan |
| `workspace_not_found` | 404 | no such workspace, or the caller cannot see it |
| `forbidden` | 403 | the role does not allow the action |
| `storage_unavailable` | 503 | database error |
| `internal_error` | 500 | unexpected failure |

## Status mapping for the one-code-per-module group

| Module (`code`) | 403 | 404 | 409 | 422 | 429 | 502 | 503 | 500 | Other |
|---|---|---|---|---|---|---|---|---|---|
| catalog (`catalog_error`) | forbidden | not found | duplicate dataset, duplicate column | invalid name, invalid column | | | storage | internal | |
| warehouse (`warehouse_error`) | forbidden | dataset not found, not found | | row rejected | | | storage | internal | 413 too many rows |
| analytics (`analytics_error`) | forbidden | not found | duplicate metric | invalid metric | | | storage | internal | |
| pipelines (`pipeline_error`) | forbidden | not found | invalid transition | invalid name | quota denied | | storage | internal | |
| data sources (`data_source_error`) | forbidden | not found | | invalid name, kind, endpoint; bad payload | | fetch failed | storage | internal | |
| email (`email_error`) | | template not found | suppressed recipient | unknown or missing variable, malformed template, invalid recipient | quota denied | | storage | internal | |
| ai (`ai_error`) | forbidden | not found | | invalid brief | quota denied | provider rejected, unusable output | provider unavailable, not configured, storage | internal | |
| admin (`admin_error`) | not an operator | unknown limit, not found | | invalid value | | | storage | internal | |

## Codes returned by bootstrap handlers

| Code | Status | Where |
|---|---|---|
| `idempotency_key_required` | 400 | `POST .../pipelines/{pipeline}/runs` without the header |
| `malformed_body` | 400 | payment webhook body cannot be read |
| `invalid_signature` | 401 | payment webhook signature does not match |
| `unknown_plan` | 422 | payment webhook names a plan that does not exist |
| `forbidden` | 403 | audit, billing, column, dataset, email and subscription requests when the role is too low |
| `not_found` | 404 | unknown route, unknown session, or unknown dataset or column in the dataset handlers |
| `workspace_not_found` | 404 | audit and email requests for a workspace the caller cannot see |
| `dataset_has_rows` | 409 | adding a column to a dataset that already has rows |
| `dataset_in_use` | 409 | deleting a dataset that a metric or a pipeline still uses |
| `duplicate_column` | 409 | column name already exists |
| `only_column` | 409 | removing the last column of a dataset |
| `nothing_to_change` | 409 | cancel or resume with no paid period to change |
| `invalid_column` | 422 | column name or type is invalid |
| `invalid_query` | 422 | `limit` or `offset` is not a whole number, or a required `key` is missing |
| `storage_unavailable` | 503 | audit and webhook handlers when the database fails |
| `unavailable` | 503 | billing, entitlements, plans, subscription, usage, column and dataset handlers when the database fails |
| `internal_error` | 500 | unexpected failure in audit or webhook handlers |

## Quota and entitlement outcomes

The quota check returns one of seven decisions (`quota_decision.blood`) and the presentation layer maps each to a status:

| Decision | Status | Operation allowed |
|---|---|---|
| `Allowed` | 200 | yes |
| `AllowedWithWarning` | 200 | yes |
| `FeatureNotEntitled` | 403 | no |
| `QuotaExhausted` | 402 | no |
| `ResourceLimitReached` | 402 | no |
| `SubscriptionInactive` | 403 | no |
| `TemporarilyUnavailable` | 503 | no |

Modules that consume quota (pipelines, email, AI) surface a denial as status 429 under their own code (`quota denied` above); workspace creation surfaces the limit as `resource_limit_reached` with status 402. Policy: [quota enforcement](../26-saas-commercial/02-policies/quota-enforcement-policy.md).

## Client guidance

- Treat 5xx and 503 `storage_unavailable` / `unavailable` as retryable; keep the same `Idempotency-Key` on retry.
- Treat 401 as "log in again" and clear the stored token.
- Do not parse `message`; it can change.
