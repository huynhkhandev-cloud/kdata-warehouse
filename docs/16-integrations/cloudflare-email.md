# Cloudflare Email Integration

> **Scope update.** This page describes the Cloudflare REST API and its role as the **platform default provider**. Tenants configure their own providers (Cloudflare, Postmark, SMTP, generic HTTP) through the [tenant email architecture](../26-saas-commercial/04-email-management/email-architecture.md); the Cloudflare adapter is detailed in [cloudflare-integration](../26-saas-commercial/04-email-management/cloudflare-integration.md).

Transactional email is sent through Cloudflare's Email Sending REST API **from the shared backend worker**, not from a dedicated email service ([ADR-024](../24-decisions/adr/ADR-024-cloudflare-email-integration.md), [ADR-025](../24-decisions/adr/ADR-025-shared-backend-background-worker.md)). API facts were read from Cloudflare documentation in this session **[V]**.

## API contract **[V]**

`POST https://api.cloudflare.com/client/v4/accounts/{account_id}/email/sending/send`, `Authorization: Bearer <API token>`, JSON body fields: `to`, `from`, `subject`, `html`, `text`, `attachments`, `headers`. Response `result` includes `message_id`, `delivered`, `permanent_bounces`, `queued`, `suppressed_recipients`.

Notes: **HTTP 200 does not mean delivery** (a recipient may be queued, bounced or suppressed); message size limit 25 MiB; documented error codes include 10001, 10200, 10201, 10202, 10205, 10101, 10103, 10102, 10105 (meanings to be mapped from the docs during implementation; this file does not guess them).

## Flow

```mermaid
flowchart LR
  UC[Use case] -->|same txn| OB[(outbox: email.requested)]
  OB --> Q[email queue]
  Q --> W[Worker: render template, rate limit]
  W -->|REST| CF[Cloudflare Email API]
  CF --> W
  W --> LOG[(email.delivery log)]
```

1. A use case emits `email.requested {template, locale, to, variables, idempotency_key}` through the outbox.
2. Worker renders ([email template engine](../17-storage-and-messaging/email-template-engine.md)), checks suppression list and per-recipient/tenant rate limits, calls the API.
3. Result stored in `email.delivery(id, idempotency_key, template, recipient_hash, status, provider_message_id, attempts, last_error_class, timestamps)`.
4. Statuses: `queued → sent → (delivered \| bounced \| suppressed) \| failed`. Only the API response is known synchronously; asynchronous delivery events depend on Cloudflare features not verified here **[U]** (webhooks/event subscription). Without them, "delivered" is reported as "accepted".

## Error handling

| Class | Examples | Action |
|---|---|---|
| Auth/config | invalid token, account not found | No retry; alert operators; pause queue |
| Validation | bad address, sender not verified | No retry; mark failed with reason; surface in admin |
| Rate/transient | 429, 5xx, network/TLS error | Retry with exponential backoff + jitter (`pkg/schedule`), max 5 |
| Suppressed/bounced | permanent bounce | Record, add to suppression list, notify user in app if critical (e.g. invoice) |

Idempotency: unique `idempotency_key` per logical email; the API has no verified idempotency header, so duplicate sends after an ambiguous failure are possible; mitigate by checking the delivery log before retry and accepting rare duplicates for non-critical emails **[A]**.

## Configuration

Environment: `CF_ACCOUNT_ID`, `CF_EMAIL_API_TOKEN` (secret, scoped to email sending only), `EMAIL_FROM_DEFAULT`, `EMAIL_RATE_PER_SEC`, `EMAIL_DRY_RUN`. Sender domain must be onboarded and verified in Cloudflare (DNS records: SPF/DKIM/DMARC as Cloudflare instructs) — an operational prerequisite **[U]** until the domain is chosen. Local/dev: `EMAIL_DRY_RUN=true` writes rendered mail to a dev log; CI uses a fake HTTP server.

## Outbound TLS

Requests use Blood's HTTP client over its unaudited TLS (G2). Until spike S2 decides (accept / egress proxy / FFI) the email integration is **not production-ready**; the code path is behind an interface so the transport can change.

## Email types (initial)

Verification, password reset, invitation, security alert, invoice issued, payment received, renewal reminder (T-7/T-3/T-1), grace started, suspension notice, run failure digest, export ready, quota threshold. Each is a versioned template with locale variants.

## Observability and admin

Metrics: send rate, failures by class, queue age, bounce rate. Admin: deliveries, resend, suppression management ([admin inventory](../15-platform-administration/admin-feature-inventory.md)).
