import type { ColumnType, DraftColumn, ObjectDraft, PreviewResult } from '../types/source.types.ts'

const INT = /^-?\d+$/
const DEC = /^-?\d+(\.\d+)?$/
const BOOL = new Set(['true', 'false', 'yes', 'no', '0', '1'])
const DATE = /^\d{4}-\d{2}-\d{2}/

/** Best guess for a column from its sample cells; the user can always change it. */
export function inferType(samples: readonly string[]): ColumnType {
  const cells = samples.map((s) => s.trim()).filter((s) => s.length > 0)
  if (cells.length === 0) return 'text'
  if (cells.every((c) => INT.test(c) && c !== '0' && c !== '1')) return 'integer'
  if (cells.every((c) => BOOL.has(c.toLowerCase()))) return 'boolean'
  if (cells.every((c) => DEC.test(c)))
    return cells.every((c) => INT.test(c)) ? 'integer' : 'decimal'
  if (cells.every((c) => DATE.test(c))) return 'timestamp'
  return 'text'
}

/** The row that looks like a header: the first one with the most filled cells. */
export function guessHeaderRow(grid: readonly (readonly string[])[]): number {
  let best = 0
  let bestFilled = -1
  grid.slice(0, 30).forEach((row, idx) => {
    const filled = row.filter((c) => c.trim().length > 0).length
    if (filled > bestFilled) {
      best = idx
      bestFilled = filled
    }
  })
  return best + 1
}

export function draftFromGrid(
  grid: readonly (readonly string[])[],
  headerRow: number,
): ObjectDraft {
  const header = grid[headerRow - 1] ?? []
  const body = grid.slice(headerRow)
  const columns: DraftColumn[] = header.map((raw, i) => {
    const name = raw.trim() === '' ? `Cột ${i + 1}` : raw.trim()
    return {
      sourceName: raw,
      targetName: name,
      typeName: inferType(body.map((r) => r[i] ?? '')),
      included: raw.trim() !== '',
      sensitive: false,
    }
  })
  return { headerRow, columns }
}

const KNOWN: readonly ColumnType[] = ['text', 'integer', 'decimal', 'boolean', 'timestamp']

export function draftFromColumns(preview: PreviewResult): ObjectDraft {
  const columns: DraftColumn[] = preview.columns.map((c) => ({
    sourceName: c.name,
    targetName: c.name,
    typeName: (KNOWN as readonly string[]).includes(c.type_name)
      ? (c.type_name as ColumnType)
      : 'text',
    included: true,
    sensitive: false,
  }))
  return { headerRow: 1, columns }
}
