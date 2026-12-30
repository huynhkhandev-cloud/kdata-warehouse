import { describe, expect, it } from 'vitest'
import { measures, parseConfig, upstreamColumns, withConfig } from './node-config.ts'

const tbl = (origin_id: string, cols: string[]) => ({
  layer: 'bronze' as const,
  table_name: `t_${origin_id}`,
  display_name: '',
  origin_kind: 'source',
  origin_id,
  kind: 'raw',
  columns_json: JSON.stringify(cols.map((name) => ({ name, type_name: 'text', sensitive: false }))),
  row_count: 0,
})

describe('node config helpers', () => {
  it('survives broken json and keeps other keys on patch', () => {
    expect(parseConfig('not json')).toEqual({})
    const next = JSON.parse(withConfig({ name: 'a', keys: ['x'] }, { name: 'b' }))
    expect(next).toEqual({ name: 'b', keys: ['x'] })
  })

  it('defaults an unknown aggregate function to sum', () => {
    expect(measures({ measures: [{ column: 'a', fn: 'zzz', as: 'total' }] })[0]?.fn).toBe('sum')
  })

  it('collects columns from the sources upstream of a node', () => {
    const nodes = [
      {
        id: 's',
        type: 'source.google_sheets',
        config_json: '{"source_id":"s1"}',
        position: { x: 0, y: 0 },
      },
      { id: 'a', type: 'transform.aggregate', config_json: '{}', position: { x: 1, y: 0 } },
    ]
    const cols = upstreamColumns(
      'a',
      nodes,
      [{ from: 's', to: 'a' }],
      [tbl('s1', ['day', 'amount']), tbl('other', ['secret'])],
    )
    expect(cols).toEqual(['day', 'amount'])
  })
})
