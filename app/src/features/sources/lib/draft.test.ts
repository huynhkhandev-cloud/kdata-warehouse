import { describe, expect, it } from 'vitest'
import { draftFromGrid, guessHeaderRow, inferType } from './draft.ts'

const grid = [
  ['Orders report', '', ''],
  ['', '', ''],
  ['Order No', 'Amount', 'Paid'],
  ['A-1', '120.5', 'true'],
  ['A-2', '80', 'false'],
]

describe('draft helpers', () => {
  it('finds the header row below a title and blank row', () => {
    expect(guessHeaderRow(grid)).toBe(3)
  })
  it('infers a type per column from the rows under the header', () => {
    const d = draftFromGrid(grid, 3)
    expect(d.columns.map((c) => c.typeName)).toEqual(['text', 'decimal', 'boolean'])
  })
  it('keeps text when values are mixed', () => {
    expect(inferType(['1', 'abc'])).toBe('text')
    expect(inferType(['2026-01-02', '2026-02-03'])).toBe('timestamp')
  })
})
