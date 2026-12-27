# Authentication and OIDC

## Supported sign-in methods

| Method | Status |
|---|---|
| Email + password (local) | Phase 1; Argon2id hashing — Blood Argon2 exists but is outside the CI constant-time checks **[V]**; accepted risk or alternative is tracked as spike S3 |
| Google (OIDC) | Phase 1 |
| KAuth OIDC (https://auth.kwork.io.vn) | Phase 1 (first-party IdP) |
| Organization OIDC (per-tenant, configurable) | Phase 3 (enterprise) |
| SAML | Out of scope **[U]** (demand-driven) |
| Passkeys / TOTP MFA | TOTP Phase 3, depends on crypto availability **[U]** |

## OIDC flow (all providers)

Authorization Code with **PKCE (S256)**, `state` and `nonce`.

```mermaid
sequenceDiagram
  participant B as Browser (app)
  participant API as KData API (identity module)
  participant IdP as OIDC provider
  B->>API: GET /auth/oidc/{provider}/start?return=...
  API-->>B: 302 to IdP authorize (state, nonce, code_challenge)
  Note over API: state, nonce, verifier stored server-side, 10 min TTL, single use
  B->>IdP: authenticate
  IdP-->>B: 302 /auth/oidc/{provider}/callback?code&state
  B->>API: callback
  API->>IdP: token request (code, verifier) over TLS
  IdP-->>API: id_token, access_token
  API->>API: verify signature (JWKS), iss, aud, exp, nonce
  API->>API: resolve/link identity, create session
  API-->>B: Set-Cookie session; 302 return
```

### KAuth specifics **[V]**

Discovery at `/oidc/.well-known/openid-configuration`; Authorization Code + PKCE S256; scope `openid` (add `email profile` if advertised); ID tokens RS256 verified against JWKS. Validate `iss` equals the discovery issuer, `aud` equals our client id, `exp`, `nonce`. Register redirect URIs exactly.

### Provider configuration

`identity.provider(id, tenant_id nullable, kind google|kauth|oidc, issuer, client_id, client_secret_ref, scopes, enabled, allowed_domains, jit_provisioning, role_mapping)`; secrets via the secrets module (never plaintext in DB). Discovery documents and JWKS are cached with TTL and refreshed on `kid` miss with rate limits.

## Blood constraints **[U]**

RS256/RSA verification and JWKS handling are unconfirmed in Blood's `pkg/jwt` (early). Outbound TLS to IdPs uses Blood's unaudited TLS ([blood-feasibility](../13-backend/blood-feasibility.md#blood-constraints-that-shape-the-design)). Options: implement RS256 verification via audited native library through FFI, or verify tokens in a small sidecar. Decision deferred to spike S2 ([ADR-001](../24-decisions/adr/ADR-001-blood-production-feasibility.md)); no auth feature is declared production-ready before it.

## Security controls

| Control | Detail |
|---|---|
| Redirect validation | `return` URL must be same-origin path allow-list |
| State/nonce | Server-side, single-use, bound to the browser via a short-lived cookie |
| Email trust | Only use `email` when `email_verified = true`; never auto-link on unverified email |
| Rate limiting | Per IP and per account on login, callback, password reset |
| Brute force | Progressive delay, lockout notifications through email |
| Password policy | Length ≥ 12, breached-password check (k-anonymity API **[U]** or local list), no composition rules |
| Audit | Login success/failure, link/unlink, provider config changes |
| Enumeration | Uniform responses for existing/non-existing accounts |

## Organization OIDC

A tenant admin registers their IdP (issuer, client, claims mapping). The platform verifies domain ownership (DNS TXT) before enabling domain-bound login, supports JIT provisioning with default role, optional "enforce SSO" (disables password for the domain's users, with break-glass owner), and group-claim → role mapping. Issuer URLs must be public HTTPS (SSRF guard: Blood `http` client refuses private IPs **[V]**; additional allow-list checks on discovery URLs).
