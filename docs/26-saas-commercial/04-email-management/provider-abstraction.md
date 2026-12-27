# Email Provider Abstraction

[ADR-031](../../24-decisions/adr/ADR-031-email-provider-abstraction.md). The email domain depends on a **port**; adapters implement it. Adding a provider means adding an adapter and a catalogue row, with no change to routing, delivery, metering or template code.

## Port

```text
port EmailProvider {
  descriptor() -> ProviderDescriptor                 // key, capabilities, config schema (non-secret + secret fields)
  validate_config(cfg, secrets) -> [ConfigIssue]     // offline checks (syntax, required fields, URL rules)
  test_connection(conn) -> TestResult                // live, side-effect-free where possible
  verify_sender(conn, identity) -> SenderStatus      // domain/sender verification state, if supported
  send(conn, message, ctx) -> SendOutcome            // one logical message
  classify_error(raw) -> ErrorClass                  // see below
  parse_event(raw_request, conn) -> [ProviderEvent]  // webhook/poll normalization, if supported
  poll_events(conn, since) -> [ProviderEvent]        // optional
}

SendOutcome = Accepted{provider_message_id, raw_status} | Rejected{class, code, retry_after?}
            | NotSent{class} | Uncertain{reason}
```

`ErrorClass` ∈ { `auth` (credentials invalid; do not retry; mark connection unhealthy), `validation` (message invalid; permanent), `recipient` (invalid/suppressed/inactive; permanent for this recipient), `rate_limited` (retry after), `transient` (retry), `quota_provider` (provider-side account limit), `config` (sender not verified, domain missing), `unknown` }. The *outcome* type matters more than class for fallback ([routing](email-routing-and-fallback.md)): only `NotSent` and definitive `Rejected` allow safe fallback.

## Message model (provider-neutral)

`from{name,email}`, `reply_to`, `to[]` (one recipient per delivery), `subject`, `html`, `text`, `headers` (allow-listed custom headers incl. `X-KData-Delivery`), `attachments` (if capability), `tags/metadata` (if capability), `message_id` (our generated RFC 5322 id where the provider honors it), `stream` (provider-specific, from config).

## Capability matrix

Capabilities are explicit flags; the UI, validation and routing consult them. Do not assume equality.

| Capability | Cloudflare Email Service | Postmark | Custom SMTP | Generic HTTP |
|---|---|---|---|---|
| Transport / API | REST `POST …/email/sending/send` **[V]** | REST `POST /email`, batch `/email/batch` **[V]** | SMTP submission (RFC 6409 / 5321; STARTTLS or implicit TLS; recalled **[A]**) | Tenant-defined HTTPS request |
| Auth | Bearer API token **[V]** | `X-Postmark-Server-Token` (server) / `X-Postmark-Account-Token` (account) **[V]** | AUTH PLAIN/LOGIN (+SCRAM) over TLS **[A]** | Header/query/bearer/basic secret fields |
| Max message size | 25 MiB **[V]** | 10 MB single API, 50 MB batch **[V]** | Server-defined (`SIZE` extension) **[A]** | Config `max_bytes` |
| Attachments | ✔ **[V]** (`attachments`) | ✔ ≤ 10 MB total **[V]**; not retrievable later | ✔ MIME | Config-dependent |
| Provider message id | `result.message_id` **[V]** | `MessageID` **[V]** | Queue id from `250` reply text (server-specific, unreliable) **[A]** | Mapped from response by rule |
| Acceptance semantics | `delivered`, `queued`, `permanent_bounces`, `suppressed_recipients` flags in response **[V]**; HTTP 200 ≠ delivery **[V]** | `ErrorCode 0` = accepted for processing **[V]** | `250 OK` after DATA = accepted by that server only | Success status set + optional JSON path |
| Delivery/bounce events | **[U]** not verified | ✔ webhooks: Delivery, Bounce, SpamComplaint, Open, Click, SubscriptionChange **[V]** | ✘ (asynchronous DSN bounce emails to the envelope sender require a mailbox we cannot parse in v1) | Optional tenant-configured webhook mapping (HMAC) |
| Webhook auth | – | **No HMAC signing**; use Basic auth in URL + IP allow-list **[V]** | – | HMAC-SHA256 option (our config) |
| Sender/domain verification API | **[U]** | ✔ Domains API (DKIM, Return-Path, SPF verify) and Sender Signatures API (account token) **[V]** | ✘ (DNS guidance only) | ✘ |
| Idempotency key | None verified **[V: absent]** | None found; custom `Message-ID` header supported **[V]** | None | None |
| Suppression handling | `suppressed_recipients` in response **[V]** | Inactive recipient `ErrorCode 406` **[V]**; bounce API | Server-specific | Config |
| Batch send | – (not used) | ✔ up to 500 messages **[V]** | Pipelining per connection | – |
| Tracking (opens/clicks) | **[U]** | ✔ (opt-in) **[V]** | ✘ | ✘ |
| Rate limit signals | 429 / error codes **[V: codes listed in docs]** | HTTP 429 **[V]** | 4xx SMTP replies (421, 450, 451) **[A]** | 429 |
| Server-side templates | – (not used) | ✔ (**not used**: we render ourselves) | – | – |

We **never** use provider-side template features, so templates stay portable and tenant-owned.

## Provider catalogue

`email_provider_definition(key, name, adapter, capabilities jsonb, config_schema jsonb, status, min_plan_hint)`. `platform_default` is a definition whose connection is owned by the platform (not by a workspace).

## Adding a provider (checklist)

Implement port; define capability flags and config schema; write contract tests against the shared suite ([provider contract tests](../08-testing/email-provider-contract-tests.md)); add catalogue row and feature `email.custom_provider:allowed_types` value; docs; no changes elsewhere.

## Generic HTTP provider constraints

Because it is SSRF-prone and open-ended: HTTPS only, no redirects, DNS resolved once and pinned, private/loopback/link-local ranges denied (Blood `http` client already refuses private IPs by default **[V]**), response size cap, timeout cap, request body built **only** from a restricted mapping DSL (JSON structure with `${field}` placeholders for the neutral message fields; no code), secrets only in declared header/query slots. Gated to plans with `email.custom_provider:allowed_types` containing `http_generic`.
