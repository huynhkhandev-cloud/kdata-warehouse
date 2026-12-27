# Email Provider Contract Tests

A **shared conformance suite** run against each adapter via a fake provider server (HTTP or SMTP) that can simulate behaviors; optional live sandbox runs (nightly, secrets from CI vault) where providers allow (Postmark server sandbox/test token **[U]**; Cloudflare test account **[U]**).

## Suite (all adapters)

| ID | Behavior | Expectation |
|---|---|---|
| P1 | `validate_config` good/bad | Issues list; no secret echoed |
| P2 | `test_connection` success / auth failure / network failure | `healthy` / `Rejected{auth}` / `NotSent` |
| P3 | Send success | `Accepted` with provider message id (or documented absence for SMTP) |
| P4 | Validation error (bad address, missing body) | `Rejected{validation}` permanent |
| P5 | Auth failure | `Rejected{auth}`, connection → error after threshold |
| P6 | Rate limit | `Rejected{rate_limited}` honoring retry-after |
| P7 | 5xx / timeout after request written | `Uncertain` |
| P8 | Connect failure / DNS / TLS failure | `NotSent` |
| P9 | Inactive/suppressed recipient | `Rejected{recipient}` + suppression add |
| P10 | Oversized message | `Rejected{validation}` locally before sending when limit known |
| P11 | Header injection attempt (CR/LF in subject/from) | Rejected locally |
| P12 | Secret hygiene | No credentials in logs, errors, outcome objects |
| P13 | Capability flags truthful | e.g. adapters without events return no events; attachments rejected where unsupported |
| P14 | Idempotency/traceability | `X-KData-Delivery`/metadata present on outgoing message |
| P15 | Event parsing (where supported) | Normalized events; unknown types ignored; duplicate events idempotent |
| P16 | Webhook auth | Invalid token/credentials rejected; valid accepted |
| P17 | Redirect/SSRF policy (HTTP-based) | Redirects refused; private IPs denied |

## Provider-specific

| Provider | Extra cases (from verified docs) |
|---|---|
| Postmark | `ErrorCode 406` inactive recipient; `300` validation; `412/413` approval states; 10 MB limit; webhook payloads for Delivery/Bounce(HardBounce, Transient)/SpamComplaint/SubscriptionChange; Basic-auth + token path; retry semantics (5xx/408/429 retried; other 4xx dropped) so handler returns correctly; domain API flags `DKIMVerified`, `ReturnPathDomainVerified` |
| Cloudflare | Response with `suppressed_recipients`, `permanent_bounces`, `queued`, `delivered`; HTTP 200 without delivery; documented error codes mapping table; 25 MiB limit |
| SMTP | STARTTLS required (downgrade attack: server omits STARTTLS → abort); AUTH failure 535; `452` temporary; connection drop after DATA → `Uncertain`; dot-stuffing/line-length; MIME structure validity (parsed by a reference MIME parser in test harness); certificate validation failure |
| Generic HTTP | Success status set/JSON-path extraction, mapping DSL escaping (values cannot break JSON), body size caps |

## Routing/fallback tests (domain level, with scripted fake adapters)

F1 `NotSent` on A → B accepts: one reservation, one usage event. F2 `Uncertain` on A with `safe_only` → no fallback, reservation resolved later. F3 `Rejected{validation}` → no fallback, released. F4 `allow_duplicate_risk` category falls back after `uncertain_wait`; audit row written. F5 two workers racing the same delivery → one attempt in flight. F6 provider B rate-limited during fallback → delivery waits, no limit override. F7 restart between attempt result and commit → recovery commits once.

## Template/AI contract tests

Renderer hostile-variable fixtures; sanitizer corpus (script/event handlers/javascript: URLs/CSS url()/SVG); AI provider fake returning invalid JSON/unknown variables/script tags/oversized output → validators block; token usage accounting with provider-reported and estimated modes.

## Reporting

Matrix of adapter × test with pass/fail published in CI; a new adapter cannot be enabled in the catalogue until all mandatory cases pass.
