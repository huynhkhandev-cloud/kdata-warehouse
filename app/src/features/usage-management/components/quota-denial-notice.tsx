import type { QuotaProblem } from '../schemas/quota-problem.schema.ts'

const MESSAGES: Record<QuotaProblem['code'], string> = {
  feature_not_entitled: 'This feature is not included in your current plan.',
  quota_exhausted: 'You have used all of this allowance for the current period.',
  resource_limit_reached: 'You have reached the maximum number of these resources.',
  subscription_inactive: 'This workspace subscription is not active.',
  temporarily_unavailable: 'The service is temporarily unavailable. Try again shortly.',
}

/** Explains one denial. Only the affected feature is described; unrelated features stay usable. */
export function QuotaDenialNotice({ problem }: { readonly problem: QuotaProblem }) {
  return (
    <div role="alert">
      <p>{MESSAGES[problem.code]}</p>
      {problem.dimension !== null && <p>Affected allowance: {problem.dimension}</p>}
      {problem.resetAt !== null && <p>Resets at {problem.resetAt}</p>}
    </div>
  )
}
