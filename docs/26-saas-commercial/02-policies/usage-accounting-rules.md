# Usage Accounting Rules (Metering Policy per Feature)

Every `bucket`/`rate` dimension must declare **when it consumes**, **what releases it** and **what async behavior applies**. CI rejects registry entries lacking these.

## Rules table

| Feature:dimension | Reserve at | Commit (consumes) on | Release on | Uncertain outcome | Unit |
|---|---|---|---|---|---|
| `email.send:monthly_accepted` | API enqueue (per recipient message) | **Provider acceptance** (provider returned success/accepted for submission) | Definitive rejection before acceptance (validation, auth failure, suppressed locally, cancelled before send), delivery abandoned after max retries without acceptance | Timeout/connection reset *after* request sent: reservation stays `uncertain` until resolved by provider lookup/events or `uncertain_timeout` (default 24 h) → **commit** (conservative; avoids free duplicates) | 1 message per recipient |
| `email.send:daily_max` | same | same | same | same | message |
| `email.ai_template_generation:monthly_requests` | Request start | Successful structured result returned to the user (validated draft) | Provider error before any output, validation-failed-after-repair counts as consumed only if tokens were consumed (see AI) | – | request |
| `ai.tokens.monthly` | Request start: reserve `max_output_tokens + estimated_input` | Completion: **actual** provider-reported input+output tokens | Release unused remainder; full release on provider failure with zero tokens | Provider timeout: commit estimate flagged `estimated` | token |
| `pipeline.execute:monthly_runs` | Run **start** (transition to `Running`) | Run start (1 unit). Queued/skipped/cancelled-before-start runs do **not** consume | Run cancelled while `Submitting` before any step started | `SubmissionUnknown` → resolved to started or not by orchestration recovery; consumption keyed `pipeline:{run_id}:start` so duplicates impossible | run |
| `ingestion.run:monthly_ingested_bytes` | Per extraction batch (estimated) | Bytes **loaded into Bronze** (logical, uncompressed row payload bytes) on batch commit | Batch rolled back | Checkpoint atomicity ensures bytes counted only for committed batches | byte |
| `storage.warehouse:max_bytes` (gauge) | – (sampled) | Sample every hour: `Σ pg_total_relation_size` for workspace schemas + file store logical bytes | – | Deletions reduce at next sample; enforcement uses last sample + in-flight ingestion reservation | byte |
| `query.sql_workspace:monthly_query_seconds` | Query start (reserve statement timeout) | Actual **wall-clock execution seconds** from gateway (rounded up to 0.1 s) | Release remainder on completion/cancel | Gateway crash: reaper commits reserved-until-last-heartbeat | second |
| `query.sql_workspace:max_concurrent` | Query start (slot) | – | Query end/timeout/crash (lease expiry) | – | slot |
| `dashboard.builder:max_dashboards` (gauge) | Create under advisory lock | – (count of non-deleted) | – | – | dashboard |
| `connections.manage:max_connections` (gauge) | Create under advisory lock | – | – | – | connection |
| `workspace.members:max_members` (gauge) | Invite acceptance under lock (pending invitations optionally counted) | – | – | – | member |

**Why acceptance for email**: it is the last event the platform can observe uniformly across providers (Cloudflare and SMTP give no verified delivery events; Postmark does). Delivery confirmation is analytics, not billing ([lifecycle](../04-email-management/email-delivery-lifecycle.md)). Rejected-before-acceptance requests never consume. Fallback to a second provider after a definitive non-acceptance reuses the **same** reservation (one unit per logical email, not per attempt).

**Why run start for pipelines**: queued runs may never execute; failure after start still consumed compute; cancellation before start is free.

**Storage definition**: logical sizes (relation total size incl. indexes as PostgreSQL reports, file bytes as stored) rather than disk allocation (volume, WAL, bloat are platform cost, not tenant-attributable). Retention/deletion shrink usage at the next sample; deleted-but-retained soft-deleted data counts until purge.

**Query usage**: execution time chosen over scanned bytes because PostgreSQL does not expose reliable scanned bytes per statement uniformly **[A]**; execution count is also tracked (`query.count` meter for analytics).

## Protected categories

Emails in categories `security` (verification, password reset, new-login alert) and `billing_critical` (invoice, payment received, suspension notice, quota-limit-reached notice) are **platform-funded**: sent through the platform provider, not charged to the tenant bucket, subject to separate abuse rate limits per recipient and workspace. Customer-facing "workspace notification" categories are charged.

## Double-counting prevention

| Risk | Control |
|---|---|
| Consumer retry | `UNIQUE(workspace_id, idempotency_key)` on `usage_event` and reservation; handlers use deterministic keys |
| Outbox duplicate delivery | Same keys; `ON CONFLICT DO NOTHING` returns existing |
| Provider ambiguity | One reservation per logical delivery id across attempts/fallbacks |
| Reconciliation correction | Corrections are new events with `correction_of`, never edits |

## Corrections and refunds of usage

Platform admins can post a correction event (negative quantity) with reason and approval (e.g. incident credit); the bucket `consumed` is decremented in the same transaction; audited.
