# Tenant UI: Usage and Quota Dashboard

Route `/w/:workspace/settings/usage` (permission `usage:view`, default Admin+). Generic by construction: it renders **every tenant-visible dimension in the feature registry** with no per-feature UI code, so new features appear automatically.

## Content

| Block | Details |
|---|---|
| Summary strip | Plan, period, next reset, top 3 near-limit items |
| Meters | For each bucket dimension: progress bar (consumed + reserved vs allowance), numbers with units, threshold markers (50/80/90/100), reset date, rollover/expiring pack notes, status chip (OK / Warning / Exhausted) |
| Limits | For gauge dimensions: current count / limit (connections, dashboards, members, storage) with "over limit" indicators after downgrades |
| History | Time series per dimension (day/week/month), period selector, comparison with previous period; breakdown by user/provider/category where `dimensions` exist (e.g. email by provider/category/template; AI by feature/user/model) |
| Events | Recent denials: "Email sending blocked on 14 Jan (quota exhausted)" — tenant-safe subset of enforcement events |
| Export | CSV of usage for the period |
| Upgrade | Contextual suggestions from `remedies`, showing what the next plan gives for that dimension |

## Warnings

In-app banner at ≥ 80% (configurable); toast on crossing; email once per threshold per period to owners/admins (category `quota_warning` / `usage_limit_reached`, protected, deduplicated by `quota_notification`). The UI never re-sends; it shows "Notified on …".

## Data source

`GET /v1/usage/summary`, `/v1/usage/history`, `/v1/entitlements/effective` ([API](../07-technical-design/api-contracts.md)); aggregates are eventually consistent (seconds); the meters use live bucket counters for the current period and ledger aggregates for history — a small badge "live" vs "aggregated" avoids confusion.

## Isolation and privacy

Only the workspace's own data; user attribution shown to admins as names within the workspace; no cross-workspace comparisons; no platform cost data.

## Accessibility and responsive

Progress bars have text equivalents and `aria-valuenow`; charts have data tables; layout reflows at 320 px.
