# Custom SMTP Adapter

> Feasibility warning: Blood's package list (`pg`, `redis`, `http`, `tls`, …) contains **no SMTP client [V]**, and its TLS is TLS 1.3-only and unaudited. SMTP therefore requires implementing a minimal SMTP submission client in Blood on top of raw TCP + `pkg/tls`, or an FFI/sidecar. This is a spike item (**S11**, see [roadmap](../../23-roadmap/implementation-roadmap.md#commercial-and-email-program)). Everything below is design intent and **[A]** until S11 passes.

## Config

`host`, `port`, `security` (`starttls` | `implicit_tls`; **plaintext forbidden**), `auth` (`plain` | `login` | `none` only for allow-listed internal relays — disabled for tenants), `username` (non-secret), `password` (**secret**), `helo_name` (platform-controlled, not tenant-set), `connect_timeout`, `send_timeout`, `max_message_bytes`.

## Protocol behavior (RFC 5321/6409/3207/4954, recalled **[A]**)

1. Connect (port 587 STARTTLS or 465 implicit TLS typical), read `220`.
2. `EHLO`, require `STARTTLS` capability then upgrade; abort if TLS cannot be negotiated or the certificate fails verification (hostname + chain; no "accept invalid certs" option for tenants).
3. `AUTH`; `MAIL FROM:<return-path>`; `RCPT TO` (one recipient); `DATA`; end with `.`; read final reply.
4. Reply interpretation:

| Reply | Outcome |
|---|---|
| `250` after end of DATA | `Accepted` (by that server) — queue id parsed best-effort |
| `535` auth failed | `Rejected{auth}` |
| `550/553` mailbox/policy | `Rejected{recipient|config}` permanent |
| `552` size | `Rejected{validation}` |
| `421/450/451/452` | `Rejected{transient}` / retry |
| Connection lost **after DATA sent, before final reply** | `Uncertain` (classic SMTP ambiguity) |
| Connect/TLS/auth failure before DATA | `NotSent` |

## Network safety (SSRF and abuse)

SMTP hosts supplied by tenants must not reach internal infrastructure: resolve DNS once, deny private/loopback/link-local/metadata ranges, deny ports other than 25/465/587/2525 (25 only for plans that allow it), egress rate limits per workspace, connection timeouts, no redirect concept. Blood's `pkg/pg` dial is IPv4-only **[V]** and `http` refuses private IPs **[V]**; the SMTP dialer must implement the same policy explicitly.

## MIME construction

We build RFC 5322/2045 messages: multipart/alternative (text + html), attachments base64, `Message-ID: <delivery_id@platform-domain>`, `Date`, `Subject` encoded (RFC 2047), header injection prevention (reject CR/LF in any header value), `X-KData-Delivery`. DKIM signing is the tenant's SMTP service's job (we do not sign in v1) **[A]**.

## Events and bounces

No webhooks. Asynchronous bounces arrive at the return-path mailbox which we do not read in v1, so SMTP deliveries stay at `accepted`; analytics show "accepted by server" only. Optional later: IMAP bounce mailbox polling **[U]**.

## Connection management

Short-lived connections per delivery in v1 (simplicity); pooled sessions per connection with idle timeout later. Concurrency limited per connection (default 3) to respect server limits.

## Plan gating

`email.custom_provider:allowed_types` includes `smtp` only for Professional/Enterprise in the illustrative matrix because of support and abuse risk.

## Test connection

Connect, STARTTLS, AUTH, `RSET`/`QUIT` — no message sent.
