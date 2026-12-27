# Threat Model

Method: STRIDE per trust boundary plus abuse cases for multi-tenant data platforms. Severity uses likelihood × impact (H/M/L). Controls reference the owning design docs; residual risks are explicit. No production-readiness or compliance claim is made (SOC 2/ISO/GDPR programs are **[U]**).

## Assets

Customer warehouse data; source-system credentials; session tokens and IdP secrets; payment records; platform admin capability; AI context (metadata); encryption keys; availability.

## Trust boundaries

```mermaid
flowchart LR
  Browser -->|TLS via proxy| Proxy[Reverse proxy / WAF]
  Proxy --> API[KData API]
  API --> OPS[(Operational DB)]
  API --> WH[(Warehouse DB)]
  API --> REDIS[(Redis)]
  API --> FS[(Filesystem)]
  API -->|outbound TLS| EXT[Cloudflare / SePay / IdPs / AI provider]
  SRC[(Customer sources)] -->|connectors| API
  SEPAY[SePay] -->|webhook| Proxy
  STAFF[Platform staff] --> Proxy
```

## Threats and controls

| ID | Threat | Sev | Controls | Residual |
|---|---|---|---|---|
| T01 | **Cross-tenant data access** via SQL, API IDOR, cache keys, files | H | Per-workspace login roles & schema privileges ([query gateway](../07-data-workspace/query-gateway.md)); authz on every API call with tenant from session; object-level checks; cache keys include workspace + permission fingerprint; file auth by DB row; RLS on ops tables; isolation tests ([testing](../20-testing/testing-strategy.md#security-tests)) | Dependency on correct role provisioning; schema scale (S10) |
| T02 | SQL injection / destructive SQL via SQL workspace or AI | H | Extended protocol single statement, read-only txn, SELECT-only roles, validator, parameters | New PostgreSQL features/functions need allow-list review |
| T03 | Resource exhaustion (heavy queries, ingestion floods, upload DoS) | H | Timeouts, cost pre-check, concurrency/rate limits, quotas, queue fairness, request size limits | Aggregate abuse across many tenants → capacity alerts |
| T04 | Credential theft: source connection secrets, IdP client secrets | H | Envelope-encrypted secrets, never returned by API, redacted logs, per-connection least-privilege guidance, rotation | Master key protection depends on deployment KMS choice **[U]** |
| T05 | Session hijack / CSRF / XSS | H | HttpOnly Secure SameSite cookies, CSRF token, strict CSP with nonce, output escaping, sanitized markdown, no `innerHTML` | |
| T06 | OIDC attacks: code interception, mix-up, nonce replay, unverified email takeover | H | PKCE S256, state/nonce single-use, issuer/audience validation, `email_verified` required, no auto-link ([auth](../12-identity-and-access/authentication-and-oidc.md)) | JWKS/RSA implementation risk (G3) |
| T07 | SePay webhook forgery/replay; payment spoofing | H | HMAC or API key (constant time), timestamp window, IP allow-list, unique event id, amount+code matching, reconciliation via API ([sepay](../16-integrations/sepay.md)) | Customer paying with wrong code → manual queue |
| T08 | Prompt injection via metadata/data; AI data leakage; hallucinated objects | M-H | Metadata-only context, caller permissions, structured outputs, validators, no write tools, draft-only, logging ([AI](../11-ai-platform/ai-architecture.md)) | Provider-side data handling policy **[U]** |
| T09 | SSRF via connectors, OIDC discovery, webhooks, AI provider URLs | H | Blood HTTP client refuses private IPs by default **[V]**; allow-list of destinations for admin-configured URLs; DNS-rebinding guard by resolving once and pinning; connectors for databases can reach customer networks only through declared egress rules | DB connectors use `pg` dial, not the HTTP client: need explicit private-range policy per tenant |
| T10 | Malicious connector / plugin code | H | No third-party in-process plugins in MVP; built-in connectors only; future connectors run as separate processes with restricted privileges ([connector framework](../05-data-platform/connector-framework.md)) | |
| T11 | Malicious file upload (malware, bombs, path traversal, CSV injection) | M | Type allow-list, size limits, safe naming, attachment download, formula neutralization, optional scanning | Malware scanning off by default |
| T12 | Insider/staff abuse | H | Separate staff identity+MFA, least privilege, four-eyes, break-glass time-boxed, append-only platform audit, no default data access | Super-admin trust |
| T13 | Secret/PII in logs or errors | M | Structured logging with redaction, error mapping, PII policy, tests grepping logs for canary secrets | |
| T14 | Supply chain: compiler/dependency compromise, unpinned images | M | Pin Blood compiler commit and dependencies, review diffs, SBOM, reproducible build, minimal image, signature verification **[R]** | Small ecosystem = fewer eyes |
| T15 | Unaudited crypto/TLS defects in Blood | H | Inbound TLS at proxy; outbound options per S2; audited libs for password hashing/AES if S3 fails; avoid custom crypto | Open until S2/S3 |
| T16 | Memory-safety/UB in pre-alpha language | M-H | Fuzzing of parsers, soak tests, supervisor restarts, limits on untrusted input size, small FFI surface | Cannot be eliminated pre-1.0 |
| T17 | Data loss / corruption (bad migration, run bug, ledger skew) | H | Atomic checkpoint+data commit, forward-only tested migrations, backups with restore drills, soft deletes in Silver | RPO/RTO targets **[U]** |
| T18 | Replay/duplication in queues causing double effects (double email, double activation) | M | Idempotency keys, processed table, unique provider event ids | Rare duplicate emails accepted |
| T19 | Redis compromise/exposure | M | ACL + TLS, no sensitive payloads, key prefixes, caches rebuildable | |
| T20 | Enumeration & brute force on auth | M | Uniform responses, rate limits, lockouts, breached-password checks | |
| T21 | Subscription abuse (entitlement bypass, free-tier farming) | M | Server-side entitlement checks, signup friction (email verify), usage anomaly detection | |
| T22 | Clickjacking, open redirect, CORS misconfig | M | `frame-ancestors none`, redirect allow-list, strict CORS | |

## Security requirements checklist (for release gates)

- [ ] Isolation test suite passes (every endpoint × two tenants).
- [ ] Hostile SQL corpus all contained.
- [ ] No secret appears in logs (canary test).
- [ ] Dependency and image scan clean or accepted.
- [ ] S2/S3 resolved or compensating controls deployed.
- [ ] Backup restore drill performed within last 30 days.
- [ ] Staff access review done.

## Out of scope

Physical security, endpoint security of staff laptops, customer-side source system hardening, formal certification.
