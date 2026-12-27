# Quota Enforcement Policy

## Principles

1. Enforcement is **backend-only**; UIs display entitlements but never decide.
2. Enforcement is **per feature dimension**. Exhausting `email.send:monthly_accepted` denies only operations that reserve it; `email.template`, `dashboard.builder`, `pipeline.execute`, `ai.*` are untouched (acceptance #12–#14). The workspace is never suspended because a single quota ran out.
3. Existing data is preserved and readable.
4. Nothing is silently discarded: every denial or deferral is visible to the user and recorded.

## Seven decision outcomes

| Outcome | Code | HTTP | Meaning |
|---|---|---|---|
| Allowed | `allowed` | 2xx | Proceed |
| Allowed with warning | `allowed_with_warning` | 2xx + `warnings[]` | Proceed; threshold crossed (see below) |
| Feature not in plan | `feature_not_entitled` | 403 | Switch off for this workspace |
| Quota exhausted | `quota_exhausted` | 402 | Bucket/rate has no remaining allowance |
| Resource limit reached | `resource_limit_reached` | 402 | Gauge limit hit (e.g. connections) |
| Subscription inactive | `subscription_inactive` | 403 | Suspended/expired restriction applies |
| Temporarily unavailable | `temporarily_unavailable` | 503 + `Retry-After` | Provider/infra failure; **not** a quota decision |

`402` is chosen because the remedy is commercial (upgrade/add-on/wait for reset) **[R]**; clients distinguish by `code`, not status alone.

Structured body:

```json
{ "error": { "code": "quota_exhausted", "message": "Monthly email allowance used",
  "feature": "email.send", "dimension": "monthly_accepted",
  "limit": 100, "used": 100, "reserved": 0, "unit": "message",
  "resets_at": "2027-01-15T00:00:00Z",
  "remedies": [ { "type": "upgrade", "plan_key": "starter" }, { "type": "addon", "addon_key": "email_pack_10k" } ],
  "request_id": "..." } }
```

`remedies` lists only tenant-visible plans/add-ons.

## Order of evaluation

1. Authentication, workspace membership, permission (RBAC) — a quota never reveals resources to unauthorized users.
2. Subscription state restriction.
3. Feature switch / set membership.
4. Gauge limits / rate limits.
5. Bucket reservation.
Each step short-circuits with the corresponding outcome.

## Thresholds and notifications

`quota_policy(id, feature_key, dimension, warn_thresholds [50,80,90,100], overage_policy, async_on_exhausted, notify_roles, upgrade_hint)`; defaults are data and per plan-version overridable.

- Crossing a threshold sets `bucket.warn_level` and creates **one** `quota_notification(bucket_id, threshold)` — unique constraint prevents repeats within a period; re-arming happens at reset.
- Actions per threshold (configurable): in-app banner/usage widget, email to workspace admins (category `quota_warning`, `usage_limit_reached` at 100%), webhook-free. Quota emails are **protected-category** and do not themselves consume the exhausted email quota ([accounting](usage-accounting-rules.md#protected-categories)) but are rate-limited.
- 50% is informational (UI only by default); 80/90 warn; 100 deny.

## When quota is exhausted

1. Reject new consumption (decision `quota_exhausted`).
2. Return the structured response above.
3. Preserve existing data (no deletes).
4. Preserve unrelated entitlements.
5. Continue other features.
6. Record `quota_enforcement_event(workspace, feature, dimension, decision, actor, resource_ref, at)` — sampled/aggregated for high-volume denials (first denial per bucket-period stored in full, subsequent counted in the same row).
7. Show usage + reset date in UI.
8. Show the remedy.

## Asynchronous work: explicit behavior per resource type

| Resource | Behavior when allowance is exhausted | Rationale |
|---|---|---|
| Outbound email (`email.send`) | Enqueue request **rejected** at API (402). Already-reserved queued deliveries continue. | Prevent unbounded backlog |
| Scheduled pipeline run | Run created in state `Skipped` with reason `quota_exhausted`, visible in run history and notified once per period; schedule stays enabled | Visible, no silent loss; resumes after reset/upgrade |
| Manual pipeline run | Rejected (402) | Immediate feedback |
| In-flight pipeline run crossing storage/ingest limits | Run paused at the next batch boundary → state `NeedsAttention` (`quota_blocked`); resumable after upgrade or cleanup; data loaded so far is retained | Avoid half-written batches |
| AI request | Rejected (402) | Interactive |
| AI long jobs (future) | `waiting_quota` queue state up to 24 h, then failed with refund of reservation | Bounded wait |
| Export | Rejected | Interactive |
| Query | Rejected pre-flight if bucket empty; running queries finish | |
| Outbox email to protected category | Always proceeds (platform-funded) | Security/billing must reach users |

## Warnings are not denials

`allowed_with_warning` returns the threshold crossed so UIs can warn inline.

## Platform kill switches

A platform admin can globally disable a feature or provider (`feature_flag` / `provider health`); gate returns `temporarily_unavailable` with `reason=maintenance`.
