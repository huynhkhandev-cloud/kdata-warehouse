/** Problem-details body the API returns for entitlement and quota denials (docs/22-development-standards/error-handling-and-validation.md). */
export const QUOTA_DENIAL_CODES = [
  'feature_not_entitled',
  'quota_exhausted',
  'resource_limit_reached',
  'subscription_inactive',
  'temporarily_unavailable',
] as const

export type QuotaDenialCode = (typeof QUOTA_DENIAL_CODES)[number]

export interface QuotaProblem {
  readonly code: QuotaDenialCode
  readonly dimension: string | null
  readonly limit: number | null
  readonly used: number | null
  readonly resetAt: string | null
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const numberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

const stringOrNull = (value: unknown): string | null => (typeof value === 'string' ? value : null)

/** Returns a typed problem, or null when the body is not a recognised quota denial. */
export function parseQuotaProblem(body: unknown): QuotaProblem | null {
  if (!isRecord(body)) return null
  const code = QUOTA_DENIAL_CODES.find((candidate) => candidate === body.code)
  if (code === undefined) return null
  return {
    code,
    dimension: stringOrNull(body.dimension),
    limit: numberOrNull(body.limit),
    used: numberOrNull(body.used),
    resetAt: stringOrNull(body.reset_at),
  }
}
