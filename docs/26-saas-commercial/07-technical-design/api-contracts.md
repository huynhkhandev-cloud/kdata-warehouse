# API Contracts

Conventions: `/v1`, JSON, cursor pagination, problem-style errors `{error:{code,message,details,request_id}}`, `Idempotency-Key` on creates/payments/sends ([backend architecture](../../13-backend/backend-architecture.md)). Tenant APIs are workspace-scoped (`/v1/workspaces/{wid}/…`); membership and permission are checked before any entitlement logic; unauthorized ⇒ `404` for foreign resources. Quota decisions return the [structured error](../02-policies/quota-enforcement-policy.md#seven-decision-outcomes). Payloads below are abridged.

## Plan discovery and subscription (tenant)

| Method & path | Permission | Notes |
|---|---|---|
| `GET /v1/plans` | `billing:view` | Published public plan versions, tenant-visible features/dimensions, prices; includes `current: true` marker |
| `GET /v1/workspaces/{wid}/subscription` | `billing:view` | State, pinned version, period, pending change, grace dates, next invoice |
| `POST /v1/workspaces/{wid}/subscription/changes` | `billing:manage` | `{target_plan_version_id, kind: upgrade\|downgrade}` → `202` with preview/invoice; `409` if a change is pending |
| `DELETE /v1/workspaces/{wid}/subscription/changes/{id}` | `billing:manage` | Cancel pending change |
| `POST /v1/workspaces/{wid}/subscription/cancel` / `…/resume` | `billing:manage` | Cancel at period end / undo |
| `GET /v1/workspaces/{wid}/invoices`, `/invoices/{id}`, `/payments` | `billing:view` | Includes payment instruction (QR url, bank, code) for open invoices |
| `GET /v1/workspaces/{wid}/addons`, `POST …/addons` | `billing:manage` | Phase 6+ |

## Entitlements, usage, quota

| Endpoint | Purpose |
|---|---|
| `GET /v1/workspaces/{wid}/entitlements/effective` | Effective tenant-visible dimensions with limits and provenance label (not internal reasons) |
| `POST /v1/workspaces/{wid}/entitlements/check` | `{feature, dimension, quantity?}` → decision (UI pre-flight only; not a guarantee, no reservation) |
| `GET /v1/workspaces/{wid}/usage/summary` | Current buckets/limits/resets |
| `GET /v1/workspaces/{wid}/usage/history?feature=&from=&to=&grain=` | Aggregates |
| `GET /v1/workspaces/{wid}/usage/export?period=` | CSV |

```json
// GET …/usage/summary (abridged)
{ "period": {"start":"2027-01-15T00:00:00Z","end":"2027-02-15T00:00:00Z"},
  "buckets": [ { "feature":"email.send","dimension":"monthly_accepted","unit":"message",
    "allowance":100,"consumed":97,"reserved":1,"available":2,"warn_level":90,
    "resets_at":"2027-02-15T00:00:00Z" } ],
  "limits": [ { "feature":"connections.manage","dimension":"max_connections","limit":2,"current":2,"over_limit":false } ] }
```

## Workspace creation / ownership

`POST /v1/workspaces` (`Idempotency-Key`) → `201 {workspace, subscription:{plan:"free",…}}`; `409 workspace_limit_reached {limit, owned}`. `POST /v1/workspaces/{wid}/ownership-transfer`, `POST /v1/ownership-transfers/{id}/accept`.

## Email settings

| Endpoint | Permission |
|---|---|
| `GET /v1/email/provider-types` | `email:view` — types allowed for plan + capabilities |
| `GET/POST /v1/workspaces/{wid}/email/providers` | `email:manage_providers` — create body includes `config` and `secrets` (write-only); responses show `secrets: {configured:true,last4}` |
| `PATCH /…/providers/{id}` | update non-secret config, enable/disable, set default |
| `PUT /…/providers/{id}/secrets` | rotate credentials (write-only; returns only metadata) |
| `POST /…/providers/{id}/validate` | offline validation → issues[] |
| `POST /…/providers/{id}/test` | live connection test |
| `POST /…/providers/{id}/verify-sender` | where supported |
| `DELETE /…/providers/{id}` | soft delete (409 if referenced) |
| `GET/POST/PATCH/DELETE /…/email/sender-identities` | sender name/email/reply-to/default language |
| `GET/PUT /…/email/routing` | default provider, category rules, fallback policy |
| `POST /…/email/test-send` | `{template_id, locale}` → sends to acting user |
| `GET /…/email/deliveries?state=&category=&provider=&template=&from=&to=&q=` | `email:view`; `q` = exact address (hashed) or message id |
| `GET /…/email/deliveries/{id}` | attempts and events |
| `GET /…/email/analytics?from=&to=&group_by=` | per entitlement level |
| `POST /v1/webhooks/email/{provider}/{token}` | provider events (public, authenticated per provider) |

Example error when quota is out for a quota-consuming call:

```json
HTTP/1.1 402
{ "error": { "code": "quota_exhausted", "feature": "email.send", "dimension": "monthly_accepted",
  "limit": 100, "used": 100, "resets_at": "2027-02-15T00:00:00Z",
  "remedies": [ {"type":"upgrade","plan_key":"starter"} ] } }
```

## Templates

`GET/POST /…/email/templates`, `GET/PATCH/DELETE …/{id}`, `POST …/{id}/duplicate`, `POST …/{id}/archive`, `GET/POST …/{id}/versions`, `POST …/{id}/versions/{n}/publish`, `POST …/{id}/versions/{n}/restore`, `PUT …/bindings`, `POST …/{id}/preview` (`{version, locale, variables}` → sanitized html/text/subject + issues), `GET /…/email/variables?category=`, `POST …/validate`.

## AI template generation

`POST /…/email/templates/ai/generate`, `…/ai/rewrite`, `…/ai/translate`, `…/ai/subjects`, `…/ai/suggest-variables`, `…/ai/explain` — body `{template_id?, version?, instruction, tone?, locale?, brand?}`; success returns a **draft version** + `validation` + `usage:{requests:1,tokens:{input,output}}`; `402 quota_exhausted` when AI buckets are out (manual endpoints unaffected); `503 temporarily_unavailable` when the provider is down. `POST …/ai/validate-variables` is deterministic and free.

## Platform (staff) APIs (`/v1/platform/*`, platform session only)

| Area | Endpoints |
|---|---|
| Features | `GET /features`, `PATCH /features/{key}` (display text, visibility), `PUT /features/{key}/flag` (kill switch/rollout) |
| Plans | `GET/POST /plans`, `POST /plans/{id}/versions` (clone), `PUT /plan-versions/{id}` (draft only), `POST /plan-versions/{id}/validate`, `POST /plan-versions/{id}/publish`, `POST /plan-versions/{id}/deprecate` |
| Quota policies | `GET/PUT /quota-policies/{id}` |
| Migrations | `POST /plan-migrations` (dry-run), `POST /plan-migrations/{id}/approve`, `…/execute`, `…/rollback` |
| Subscriptions | `GET /subscriptions?…`, `POST /workspaces/{wid}/subscription/assign`, `…/extend-grace`, `…/comp-period` |
| Entitlements | `GET /workspaces/{wid}/entitlements/explain`, `POST/DELETE /workspaces/{wid}/overrides`, `POST /workspaces/{wid}/grants`, `POST /overrides/{id}/approve` |
| Users | `GET /users/{id}/ownership`, `PUT /users/{id}/limits/workspaces-owned` |
| Usage | `GET /workspaces/{wid}/usage`, `GET /usage/ledger`, `POST /usage/corrections`, `POST /buckets/{id}/recompute`, `GET /quota/enforcement-events`, `GET /usage/export` |
| Payments | `GET /payments/unmatched`, `POST /payments/{id}/assign`, `POST /invoices/{id}/mark-paid` (four-eyes), `POST /refunds` |
| Email ops | `GET /email/provider-health`, `GET /email/queue`, `POST /email/deliveries/{id}/retry` |

All platform mutations require `reason` and write `platform_audit`; four-eyes endpoints return `202 pending_approval` until a second staff member approves.

## Compatibility

Additive changes within `/v1`; new decision codes are additive (clients treat unknown `code` as generic denial with `message`). OpenAPI spec generation **[U]** (G9); contract tests guard drift.
