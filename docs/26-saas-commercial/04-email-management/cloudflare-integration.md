# Cloudflare Email Service Adapter

Verified API facts are recorded in [16-integrations/cloudflare-email](../../16-integrations/cloudflare-email.md): `POST https://api.cloudflare.com/client/v4/accounts/{account_id}/email/sending/send`, Bearer API token, JSON fields `to/from/subject/html/text/attachments/headers`, response `result` with `message_id`, `delivered`, `permanent_bounces`, `queued`, `suppressed_recipients`; HTTP 200 ≠ delivery; 25 MiB limit; documented error codes 10001, 10200, 10201, 10202, 10205, 10101, 10103, 10102, 10105 **[V]** (meanings must be taken from Cloudflare's documentation during implementation; not guessed here).

## Two roles of this adapter

1. **Platform default provider** (platform-owned connection; protected categories and Free workspaces).
2. **Tenant connection** (tenant supplies own `account_id` and a scoped API token).

## Tenant config schema

| Field | Secret | Notes |
|---|---|---|
| `account_id` | no | Cloudflare account identifier |
| `api_token` | **yes** | Token should be scoped to email sending only; UI instructs |
| `default_from` | no | Must be a sender/domain the tenant has onboarded in Cloudflare **[U]**: how onboarding/verification state can be queried via API was **not verified** |

## Behavior mapping

| Provider result | `SendOutcome` | Note |
|---|---|---|
| 2xx with message id, recipient not in `suppressed_recipients`/`permanent_bounces` | `Accepted` (`queued`/`delivered` flags recorded as hints) | Delivered flag may be true immediately: store as `provider_reported_delivered`, still *accepted* for metering |
| 2xx with the recipient in `suppressed_recipients` | `Rejected{recipient, suppressed}` → release reservation, add to workspace suppression list | |
| 2xx with `permanent_bounces` for recipient | `Rejected{recipient}` hard bounce recorded | Consume? Rule: **no** — acceptance is not established; release |
| 401/403 / auth codes | `Rejected{auth}` | Connection → `error` after N consecutive |
| 4xx validation | `Rejected{validation}` | Permanent |
| 429 | `Rejected{rate_limited, retry_after}` | Retry same provider; no fallback until policy time elapsed |
| 5xx / timeout after request written | `Uncertain` | No automatic fallback ([routing](email-routing-and-fallback.md)) |
| DNS/connect/TLS failure before request sent | `NotSent` | Safe to retry/fallback |

## Events

No verified delivery/bounce event stream **[U]**. Until verified: status stays at `accepted` (+ `provider_reported_delivered` when the response says so). If Cloudflare offers event webhooks/logs API, an `parse_event` implementation is added without model changes.

## Identity and duplicates

Because no idempotency header was found **[V: absent]**, the adapter adds `X-KData-Delivery: <delivery_id>` header (allowed via `headers`) for traceability in the recipient's raw message and for support, and relies on our delivery-level idempotency ([ADR-034](../../24-decisions/adr/ADR-034-email-delivery-idempotency-and-fallback.md)).

## Outbound TLS

Uses Blood's HTTP client over its unaudited TLS (gap G2); strategy decided in spike S2 ([blood-feasibility](../../13-backend/blood-feasibility.md#gaps)).

## Test connection

Without sending mail: validate token format; call a read-only Cloudflare endpoint that can verify token validity **[U: endpoint not verified here]**; if none is available, "test" = send a test email to the acting user ([configuration](tenant-provider-configuration.md)).
