import { describe, expect, it } from 'vitest'
import { parseQuotaProblem } from './quota-problem.schema.ts'

describe('parseQuotaProblem', () => {
  it('parses a quota exhaustion denial with its dimension and reset time', () => {
    const problem = parseQuotaProblem({
      code: 'quota_exhausted',
      dimension: 'email.send:monthly_accepted',
      limit: 100,
      used: 100,
      reset_at: '2027-01-01T00:00:00Z',
    })
    expect(problem).toEqual({
      code: 'quota_exhausted',
      dimension: 'email.send:monthly_accepted',
      limit: 100,
      used: 100,
      resetAt: '2027-01-01T00:00:00Z',
    })
  })

  it('keeps unknown numeric fields as null instead of inventing values', () => {
    expect(parseQuotaProblem({ code: 'feature_not_entitled', limit: 'many' })).toEqual({
      code: 'feature_not_entitled',
      dimension: null,
      limit: null,
      used: null,
      resetAt: null,
    })
  })

  it('rejects bodies that are not recognised quota denials', () => {
    expect(parseQuotaProblem({ code: 'validation_error' })).toBeNull()
    expect(parseQuotaProblem(null)).toBeNull()
    expect(parseQuotaProblem('quota_exhausted')).toBeNull()
  })
})
