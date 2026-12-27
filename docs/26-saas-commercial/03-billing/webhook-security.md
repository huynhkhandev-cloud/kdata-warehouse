# Payment Webhook Security

Endpoint: `POST /v1/webhooks/sepay` (public). Verification options are those SePay documents: none, API Key (`Authorization: Apikey …`) or HMAC-SHA256 (`X-SePay-Signature: sha256=…` over `{timestamp}.{raw_body}` with `X-SePay-Timestamp`) **[V]**. We require **HMAC** in production; API key only as a fallback.

## Request handling sequence

1. Size limit (≤ 64 KB) and content-type check before reading.
2. Read the **raw body bytes** (do not re-serialize).
3. Verify: timestamp within ±5 minutes (SePay recommends rejecting older **[V]**); compute HMAC-SHA256 over `{timestamp}.{raw_body}` using the secret from the secrets module; compare in **constant time**. Failure → `401`, no body detail, metric + rate-limited log (no payload).
4. Optional IP allow-list at the reverse proxy (SePay recommends **[V]**); list maintained from SePay documentation **[U]** (not retrieved here).
5. Parse JSON strictly; require known fields and types; ignore unknown fields (kept in raw).
6. Persist `payment_provider_event` (`UNIQUE(provider, external_id)`); on conflict treat as duplicate.
7. Enqueue processing via outbox; respond `200` with exactly `{"success": true}` **[V]** within a second. Processing errors never change the response (already acknowledged), they become dead letters with alerts.

## Secret management

Webhook secret stored encrypted; rotation supports **two active secrets** (current + previous) for a window so rotation does not drop events; rotation is a platform operation with audit.

## Replay and idempotency

Replays within the timestamp window with the same body hit the unique event id and are no-ops; outside the window they fail verification. The event id is SePay's `id` field **[V]**; if two different bodies share an id, the second is flagged and rejected.

## Abuse controls

Rate limit per source IP; reject non-POST; constant-time compare; no secrets in logs; separate low-privilege DB role for the endpoint's persistence step **[R]**; payload fields never executed or rendered unescaped (bank `content` is customer-controlled text: treat as untrusted in admin UI).

## Dependency on Blood crypto

HMAC-SHA256 with constant-time compare must be confirmed in spike S3 ([blood-feasibility](../../13-backend/blood-feasibility.md#spikes-gono-go-gates)); until then payment webhook handling is not production-ready, and API-key authentication over TLS-terminated proxy is the documented fallback.

## Tests

Valid/invalid signature, stale timestamp, tampered body, duplicate id, oversized body, rotated secret ([reconciliation tests](../08-testing/billing-reconciliation-tests.md)).
