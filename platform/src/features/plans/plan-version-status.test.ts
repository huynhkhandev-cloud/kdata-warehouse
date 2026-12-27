import { describe, expect, it } from 'vitest'
import { canTransitionPlanVersion, isPlanVersionEditable } from './plan-version-status.ts'

describe('plan version lifecycle', () => {
  it('only drafts are editable, so published plans stay immutable', () => {
    expect(isPlanVersionEditable('draft')).toBe(true)
    expect(isPlanVersionEditable('published')).toBe(false)
  })

  it('allows the forward lifecycle and nothing else', () => {
    expect(canTransitionPlanVersion('draft', 'published')).toBe(true)
    expect(canTransitionPlanVersion('published', 'draft')).toBe(false)
    expect(canTransitionPlanVersion('retired', 'published')).toBe(false)
    expect(canTransitionPlanVersion('draft', 'retired')).toBe(false)
  })
})
