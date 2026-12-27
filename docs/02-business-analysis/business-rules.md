# Business Rules

| ID | Rule |
|---|---|
| BR-001 | A user has exactly one personal tenant. It cannot be deleted while the user exists and cannot be transferred. |
| BR-002 | An organization has at least one Owner at all times. The last Owner cannot be removed or demoted. |
| BR-003 | The subscription is owned by the tenant (billing account), not the user. Personal-tenant plans are individual; organization plans may be seat-based. |
| BR-004 | Entitlements are evaluated by the backend per request or per job start. A UI that hides a feature is not enforcement. |
| BR-005 | Exceeding a *hard* limit blocks the action with an explicit error naming the entitlement. Exceeding a *soft* limit warns and emits a usage-warning notification. |
| BR-006 | An account is never merged with another because email addresses match. Linking requires proof of both identities. |
| BR-007 | A pipeline run executes exactly one pipeline version. Publishing a new version never alters a run in progress. |
| BR-008 | A checkpoint is advanced only in the same database transaction that commits the data it describes. |
| BR-009 | A row absent from an incremental batch is not treated as deleted unless the source supplies a delete marker or a declared full snapshot of the scope. |
| BR-010 | A published metric cannot be edited in place. Editing creates a new version; deprecated metrics remain queryable and are flagged. |
| BR-011 | AI output is a draft. Saving or publishing requires an explicit user action and the permission for that action. |
| BR-012 | Payments are confirmed only by a verified server-side webhook or reconciliation record, never by a browser redirect. |
| BR-013 | A bank transfer whose amount differs from the invoice, or whose payment code is unknown, is never auto-applied. It enters manual review. |
| BR-014 | Customer data is not visible to platform staff by default. Access requires a justified, time-limited, audited grant. |
| BR-015 | Tenant deletion is a two-step, delayed process. Retention windows apply to audit and billing records. |
| BR-016 | Files and warehouse data of a suspended tenant are retained and unreadable by tenant users until reinstated. |
