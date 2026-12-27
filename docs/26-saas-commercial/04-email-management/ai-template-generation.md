# AI Email Template Generation

[ADR-033](../../24-decisions/adr/ADR-033-ai-template-generation-and-provider-abstraction.md). Reuses the platform AI architecture ([ai-architecture](../../11-ai-platform/ai-architecture.md), [workflows](../../11-ai-platform/ai-generation-workflows.md)); this is workflow 6 of that family. AI **assists**; the tenant stays in control; output is always a **draft**.

## Entitlements and independence

| Feature | Dimensions |
|---|---|
| `email.ai_template_generation` | `enabled`, `monthly_requests` (bucket), `monthly_tokens` (bucket; may share `ai.tokens.monthly`), `max_output_tokens` (config), `max_prompt_chars` (config) |
| `email.template` (manual) | independent: **manual create/edit/publish remains available when AI quota is exhausted or AI is disabled** (acceptance #14) |

Provider credentials are platform-owned and never exposed. A future tenant-owned AI provider is a `workspace_ai_provider` connection type in the `ai` module (same abstraction as email), not part of the email module.

## Operations

| Operation | Input | Output (schema-constrained JSON) |
|---|---|---|
| Generate | Natural-language brief, category, locale, tone, brand hints (workspace name, optional brand colors/logo asset id), available variable set for the category | `subject`, `html_body`, `text_body`, `sender_display_name`, `description`, `variables[]` (keys from allowed registry only), optional `localized[]` |
| Rewrite / change tone / improve clarity | Existing version + instruction | Modified fields |
| Translate | Version + target locale | New locale version draft (variables untouched) |
| Subject alternatives | Version | 3–5 subjects |
| Responsive HTML | Plain content | Responsive, table-based, inline-styled HTML |
| Suggest variables | Content | Candidate replacements for literal values (e.g. "Acme" → `{{workspace.name}}`) restricted to registry keys |
| Explain structure | Version | Natural-language explanation (no state change) |
| Validate missing variables | Version + category | Deterministic server check (not LLM): lists missing/unknown variables (no AI cost, no quota) |

## Pipeline

```mermaid
sequenceDiagram
  participant U as Admin
  participant API as email API
  participant G as EntitlementGate
  participant AI as ai module (provider abstraction)
  participant V as Validators
  U->>API: POST /email/templates/ai/generate
  API->>G: reserve requests:1 + tokens:(est. input + max_output)
  alt denied
    API-->>U: 402 quota_exhausted (manual editing still available)
  else allowed
    API->>AI: structured generation (platform provider)
    AI-->>API: JSON + token usage
    API->>V: schema check, variable check, HTML sanitize, link scheme check, size caps
    V-->>API: ok / issues (one repair round with issues fed back)
    API->>G: commit actual tokens, release remainder; usage events + AIUsageRecord
    API-->>U: draft version (source=ai) + validation report
  end
```

## Governance and safety

- **Prompt contents**: system instructions, the category contract, the allowed variable list (names, types, descriptions only — **never** variable values or workspace data), the user's brief. No row data, no recipient data.
- **Output handling**: treated as untrusted. Variables not in the allow-list → removed/flagged; HTML sanitized with the same pipeline as manual edits; `href`s limited; the model cannot add scripts, forms, tracking pixels. Preview sandboxed.
- **Human in the loop**: result is a draft version; publishing is a separate explicit action; AI-origin recorded (`source=ai`, `ai_record_id`).
- **Prompt injection** from the brief or from pasted content is mitigated by structured output and validators; the model has no tools and no network.
- **Brand/legal**: footers/unsubscribe/legal text are tenant responsibility; UI warns that AI output must be reviewed.
- **Quotas**: request size caps (`max_prompt_chars`), per-user rate limit (e.g. 10/min), concurrency 2 per workspace.
- **Provider availability**: provider outage → `temporarily_unavailable`; reservation released; circuit breaker; no fallback to another model/provider unless platform config lists one (cost recorded per provider).

## Metering and attribution (`AIUsageRecord`)

`ai_usage_record(id, workspace_id, user_id, feature_key, operation, provider, model, input_tokens, output_tokens, token_source (provider|estimated), estimated_cost_micros, actual_cost_micros?, status (succeeded|failed|partial|rejected), request_id, template_id?, latency_ms, error_class, created_at)`. One `usage_event` per dimension is emitted with keys `ai:{request_id}:requests` and `ai:{request_id}:tokens`. Failures: no output → release; partial/validation-failed outputs that consumed provider tokens → commit actual tokens and the request (conservative, documented in UI as "failed attempts that used tokens count"). Exact token counts are used when the provider reports them; else estimate (chars/4) flagged `estimated`.

Costs: price table per provider/model maintained by platform admins (`ai_model_price`) to compute estimated cost; actual cost recorded only when the provider returns it **[U]**. Platform console aggregates cost per workspace for margin analysis ([usage console](../05-platform-administration/usage-management-console.md)).

## Provider choice

Provider/model is a platform configuration (**[U]**: selection per evaluation). The adapter interface: `complete(messages, schema, limits) → {json, usage{input,output}, model, latency}`.

## Evaluation

A fixed evaluation set (brief → expected structural properties: variables present, no forbidden content, valid HTML, length) is run on prompt/model changes; thresholds **[U]**.
