# Postmark Adapter

All API facts below were read from Postmark's developer documentation in this work **[V]** (sources F8–F10 in [sources](../../25-research/sources.md)).

## Authentication

| Token | Header | Use |
|---|---|---|
| Server token | `X-Postmark-Server-Token` | Sending, message search, bounces, webhooks config for that server |
| Account token | `X-Postmark-Account-Token` | Domains API and Sender Signatures API (account scope; only account owners/admins can see it) |

Tenant config: `server_token` (**secret**), optional `account_token` (**secret**, enables automatic domain verification checks), `message_stream` (default `outbound`, the default transactional stream), `track_opens` (bool, default false).

## Send

`POST https://api.postmarkapp.com/email` with `From`, `To`, `Subject`, `HtmlBody`, `TextBody`, `MessageStream`, `ReplyTo`, `Headers[]`, `Tag`, `Metadata`, `Attachments[]`. Response: `ErrorCode`, `Message`, `MessageID`, `SubmittedAt`. Size ≤ 10 MB (single), batch endpoint ≤ 500 messages and 50 MB total.

| Postmark result | `SendOutcome` |
|---|---|
| `ErrorCode 0`, `MessageID` | `Accepted` |
| HTTP 401 / ErrorCode 10 | `Rejected{auth}` → connection unhealthy |
| 422 `ErrorCode 406` (inactive recipient) | `Rejected{recipient}` + suppression entry, release reservation |
| 422 `300` (send validation), `402/403` (JSON/fields), `1235/1236` (stream) | `Rejected{validation|config}` permanent |
| 422 `412/413` (account pending approval / not approved) | `Rejected{config}` with clear message (pending approval restricts recipients to the From domain) |
| 413 payload too large | `Rejected{validation}` |
| 429 | `Rejected{rate_limited}` |
| 500 / timeout | `Uncertain` (Postmark states the message is usually lost on 500, but we do not rely on it) |

We use the single-send endpoint by default (one recipient per delivery keeps accounting exact); batch is an optimization for bulk categories later and reserves/commits per message.

## Idempotency / identity

Postmark offers no idempotency key we found. We set `Metadata: {"kdata_delivery": id, "workspace": wid}` and `Tag` = category, and a custom `Message-ID` header derived from the delivery id **[V: custom Message-ID supported]**. After an `Uncertain` outcome the adapter may query **outbound message search** by metadata/tag/recipient to determine whether the message exists before any retry **[U: exact search parameters to verify]**.

## Webhooks (delivery events)

Postmark POSTs events: Delivery, Bounce, SpamComplaint, Open, Click, SubscriptionChange **[V]**. Normalization:

| Postmark `RecordType` | `ProviderEvent` |
|---|---|
| `Delivery` | `delivered` (`DeliveredAt`) |
| `Bounce` (`Type`/`TypeCode`: HardBounce, SoftBounce, Transient, …) | `bounced{hard/soft/transient}` + suppression for hard |
| `SpamComplaint` | `complained` + suppression |
| `Open`/`Click` | analytics events (only if tracking enabled) |
| `SubscriptionChange` | `suppressed` / reactivated |

Correlation: by `MessageID` → `email_delivery.provider_message_id`, else by metadata `kdata_delivery`.

**Webhook security.** Postmark does **not** support HMAC signature verification **[V]**; documented protection is HTTP Basic auth in the webhook URL plus IP allow-listing of Postmark ranges. Our endpoint is `POST /v1/webhooks/email/postmark/{webhook_token}` with a 256-bit per-connection token path segment **and** Basic auth credentials generated per connection and shown once to the admin for entry in Postmark, plus optional IP allow-list at the proxy. Payloads are validated structurally; the workspace is resolved only from the token, never from payload content. Retry behavior: Postmark retries on 5xx/408/429/network errors and drops on other 4xx **[V]**, so we return `200` after persisting, `5xx` only for transient internal failure.

## Domain/sender verification

With the account token: Domains API (details, verify DKIM, verify Return-Path, verify SPF; flags `DKIMVerified`, `ReturnPathDomainVerified`, `WeakDKIM`) and Sender Signatures API **[V]** → drives `email_sender_identity.verification_state`. Without it: show DNS records the tenant must set (from Postmark UI instructions) and rely on test sends.

## Provider-specific limits

10 MB message size, 500 batch size, pending-approval recipient restrictions, per-stream rules (transactional vs broadcast: marketing mail is out of scope; only transactional streams are supported).

## Sandbox

Postmark documents a server sandbox mode and fake bounces **[V: listed in docs navigation]**; used in our contract tests where available **[U]**.
