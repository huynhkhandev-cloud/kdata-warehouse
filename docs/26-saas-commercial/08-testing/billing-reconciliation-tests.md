# Billing and Reconciliation Tests

Uses a fake SePay (webhook sender with correct HMAC signing and the documented payload + a stub for `GET /v2/transactions`).

## Webhook verification

| ID | Case | Expected |
|---|---|---|
| B1 | Valid HMAC, fresh timestamp | `200 {"success": true}`; event persisted once |
| B2 | Invalid signature / missing headers | `401`; nothing persisted |
| B3 | Timestamp older than 5 min | `401` |
| B4 | Tampered body (same signature) | `401` |
| B5 | Duplicate event id (retry) | `200 {"success": true}`; no second effect |
| B6 | Same id different body | rejected + alert |
| B7 | Oversized/invalid JSON | `4xx`; no persistence |
| B8 | Secret rotation: previous and current both accepted during window | pass |
| B9 | API-key mode (fallback) | accepted only with constant-time-compared key |

## Matching and lifecycle

| ID | Case | Expected |
|---|---|---|
| M1 | Exact amount + code in `code` | invoice `paid`; subscription renewed exactly once |
| M2 | Code only in `content` with noise/lowercase | matched via normalization |
| M3 | Underpay then pay remainder | `partially_paid` → `paid` on sum |
| M4 | Overpay | `paid` + credit entry |
| M5 | Duplicate payment after paid | `duplicate_payment` queue |
| M6 | Unknown code | `unmatched` queue; digest includes it |
| M7 | `transferType=out` | recorded, not matched |
| M8 | Webhook arrives before invoice commit visible / replay order | eventual match after retry; no loss |
| M9 | Event processed twice by consumer retry | single transaction effect |
| M10 | Payment arrives during `past_due`/`suspended` | reactivation; paused schedules resumable |

## Reconciliation

R1 webhook lost → poll inserts and processes; R2 amount mismatch webhook vs API → hold + discrepancy; R3 cursor persistence across restarts; R4 daily sweep finds missing event from 2 days ago; R5 API outage tolerated, resumes; R6 pagination (`per_page` 100, `since_id`) with >250 records.

## Subscription lifecycle (time-controlled clock)

L1 renewal invoice at T-7 exactly once under scheduler double-run; L2 reminders T-3/T-1/T-0 once each; L3 `past_due` → `suspended` → `expired` timings; L4 upgrade proration amounts (table-driven, integer VND rounding); L5 scheduled downgrade effective at period end with over-limit handling; L6 cancel/undo; L7 pinned plan unaffected by new version publish; L8 migration notice flow; L9 Free auto-renewal rolls buckets.

## Money invariants

Σ transactions ≥ Σ paid invoice totals; no invoice `paid` without transaction(s); amounts integer; refunds/credits balance with ledger; invoice numbers gapless per year.

## Failure injection

Crash between persisting event and ack (SePay retries), between matching and subscription update (repair job reapplies), DB failover during processing.
