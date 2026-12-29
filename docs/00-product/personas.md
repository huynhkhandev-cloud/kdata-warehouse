# Personas

| Persona | Context | Primary jobs | Key permissions (default role) |
|---|---|---|---|
| **Independent analyst (individual)** | Personal workspace, free or individual plan | Upload files, connect one database, query, build a dashboard, ask AI | Owner of personal workspace |
| **Data analyst** | Organization member | Explore Gold datasets, write SQL, define metrics and dashboards | Data Analyst |
| **Data engineer** | Organization member | Create connectors, pipelines and transformations, monitor runs, fix quality failures | Data Engineer |
| **Business viewer** | Organization member or external viewer | View published dashboards, filter, export where allowed | Viewer |
| **Workspace admin** | Organization owner | Members, roles, SSO, billing | Owner / Admin |
| **Billing manager** | Finance contact in a customer organization | Invoices, payments, renewals | Billing Manager |
| **Platform operator** | Platform staff | Monitor scheduler, workers, queues, tenants | Operations Administrator, Data Platform Operator |
| **Customer support** | Platform staff | Diagnose a tenant's issue without default access to data | Customer Support (restricted) |
| **Platform finance** | Platform staff | Reconcile payments, adjust subscriptions | Billing Administrator, Finance Operator |
| **Security administrator** | Platform staff | Policies, audits, break-glass review | Security Administrator, Read-only Auditor |
| **AI assistant (non-human actor)** | Acts only on behalf of a signed-in user | Search metadata, draft SQL, dashboards, formulas | Inherits the caller's permissions, never more |

Staff roles and separation of duties are in [platform-roles-and-access](../15-platform-administration/platform-roles-and-access.md). Workspace roles are in [authorization](../03-saas-foundation/authorization.md).

## Journeys (condensed)

1. **Individual, first value**: sign up with Google → personal workspace created → upload CSV → bronze/silver/gold pipeline from a template → ask "monthly revenue by region" → AI draft dashboard → edit → publish privately.
2. **Organization onboarding**: owner creates organization → configures organization OIDC and enforces SSO → invites data engineers → engineer connects PostgreSQL source → schedules incremental pipeline → analyst certifies metrics → viewers get dashboards.
3. **Failure recovery**: scheduled run fails at a Silver task → email and in-app alert → engineer opens run → sees failed task, quality test and logs → fixes SQL → publishes a new pipeline version → retries from the failed task; the old run is unchanged.
4. **Renewal**: plan nears expiry → reminder emails → bank-transfer payment with a payment code → webhook confirms → subscription period extended → entitlements unchanged.
5. **First session in the current build** (what the temporary `/app` supports today): sign up → sign in → create a workspace → create a dataset with typed columns → add rows or upload a CSV → define a metric such as the sum of `amount` → add it to a dashboard → read the live value.
