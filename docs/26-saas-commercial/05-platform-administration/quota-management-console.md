# Platform Console: Quota Management

## Quota policies

`quota_policy` rows (per feature dimension, optionally per plan version) are edited here:

| Setting | Options |
|---|---|
| Warning thresholds | List of percentages (default 50/80/90/100), channel per threshold (banner, email, both) |
| Overage policy | `deny`, `soft_limit(pct)`, `allow_and_bill(cap, unit price)` |
| Reset policy | per [reset policies](../02-policies/quota-reset-and-rollover.md) |
| Rollover | none / up_to / full |
| Async behavior | per resource type: reject, skip-with-record, pause, wait (bounded) |
| Notification roles | owners, admins |
| Upgrade hint | which plan/add-on keys to suggest |

Policy changes follow the same draft/publish/versioning as plan versions when attached to a plan version; global defaults are versioned platform settings.

## Platform and user limits

| Setting | Notes |
|---|---|
| `user.workspaces.owned.max` | Global default (3); per-user override list with reason/expiry ([ownership limits](../02-policies/workspace-ownership-limits.md)) |
| Platform hard caps | Upload size, max AI output tokens, concurrent queries per warehouse, email rate per provider; applied as clamps by the resolver |
| Creation rate limits | Workspaces per user per day/month |

## Enforcement monitoring

| View | Content |
|---|---|
| Enforcement events | Stream of `quota_enforcement_event`: workspace, feature, dimension, decision, count, first/last time; filter by decision type |
| Near-limit workspaces | Workspaces ≥ 80% on any dimension, sortable; upsell candidates |
| Denial heatmap | Which dimensions deny most (indicates mispriced limits) |
| Reservation health | Stuck/expired reservations, `uncertain` email reservations count |
| Reconciliation | Latest discrepancies between counters and ledger, with "recompute from ledger" action (audited) |

## Actions (audited, reason required)

Grant temporary quota (creates a `grant`), reset a bucket (rare; posts correction events, four-eyes), recompute counters, clear a stuck reservation, adjust a user's ownership limit.

Permissions: `platform:quota:read`, `platform:quota:write`, `platform:quota:reset` (billing_admin/operator per [roles](../../15-platform-administration/platform-roles-and-access.md)).
