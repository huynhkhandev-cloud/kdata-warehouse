# Account Linking and Sessions

## Identity model

```mermaid
erDiagram
  USER ||--o{ EXTERNAL_IDENTITY : has
  USER ||--o{ SESSION : has
  USER ||--o{ MEMBERSHIP : has
  USER ||--o{ CREDENTIAL : may_have
  EXTERNAL_IDENTITY { string provider string subject string email bool email_verified }
```

A **user** is one person; **external identities** are `(provider, subject)` pairs (unique). Email is an attribute, not the key. A user may have a local credential and any number of external identities.

## Linking rules

| Case | Behavior |
|---|---|
| New `(provider, subject)`, email unknown | Create user (if tenant policy allows signup) |
| New identity, **email matches an existing user** | Do **not** auto-link. Require proof: sign in with an already-linked method, or confirm via email link sent to the existing address, then link |
| Logged-in user chooses "Link Google" | Run OIDC flow with `link=1` bound to the session; on success attach the identity (reject if already linked to another user) |
| Unlink | Allowed only if another sign-in method remains; requires recent authentication (step-up) |
| Org OIDC with verified domain | JIT user creation for that tenant; email match with existing user triggers the same confirm flow unless domain is verified and enforced |
| Email change at IdP | Identity stays bound to `subject`; email attribute refreshed, conflict resolution manual |

Rationale: account-takeover via unverified-email pre-registration is a known OIDC pitfall; we require `email_verified` and an explicit proof step ([threat model](../19-security/threat-model.md)).

## Sessions

| Item | Design **[R]** |
|---|---|
| Type | Server-side sessions with opaque random 256-bit token; cookie `HttpOnly; Secure; SameSite=Lax; Path=/`; token hashed (SHA-256) at rest |
| Store | `identity.session` in the operational DB; hot lookups cached in Redis (invalidated through outbox on revoke) |
| Lifetime | Idle 8 h, absolute 30 d (remember-me), configurable per tenant policy; rotation on privilege change/login |
| CSRF | SameSite plus per-session CSRF token header for state-changing requests; Origin check |
| API tokens | Personal access tokens (hash stored, scopes, expiry, last used) for automation, Phase 3 |
| Revocation | User "sign out everywhere"; admin revoke; automatic on password change, unlink, suspension |
| Device list | User-agent, IP (truncated per policy), last seen |
| Step-up | Sensitive actions (change email, unlink, create API token, billing changes) require re-auth within 10 min |
| Platform staff | Separate cookie name/domain scope, shorter lifetimes, mandatory MFA, see [platform roles](../15-platform-administration/platform-roles-and-access.md) |

JWT access tokens are not used for browser sessions: server-side sessions allow immediate revocation and avoid exposing the unaudited `pkg/jwt` on the hot path. **[R]**

## Tenant context

After login a user may belong to multiple tenants/workspaces; the active workspace is chosen per request (`X-Workspace` header or path) and validated against membership, never trusted from the client without check ([authorization](../03-saas-foundation/authorization.md)).

## Audit and privacy

Authentication events retained per policy; IPs stored per privacy setting; account deletion/export flows follow [business rules](../02-business-analysis/business-rules.md).
