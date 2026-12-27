/** Lifecycle of a plan version: published versions are immutable (docs/26-saas-commercial/01-domain-model/plans-and-plan-versions.md). */
export const PLAN_VERSION_STATUSES = ['draft', 'published', 'deprecated', 'retired'] as const
export type PlanVersionStatus = (typeof PLAN_VERSION_STATUSES)[number]

const NEXT: Record<PlanVersionStatus, readonly PlanVersionStatus[]> = {
  draft: ['published'],
  published: ['deprecated'],
  deprecated: ['retired'],
  retired: [],
}

export const canTransitionPlanVersion = (from: PlanVersionStatus, to: PlanVersionStatus): boolean =>
  NEXT[from].includes(to)

export const isPlanVersionEditable = (status: PlanVersionStatus): boolean => status === 'draft'
