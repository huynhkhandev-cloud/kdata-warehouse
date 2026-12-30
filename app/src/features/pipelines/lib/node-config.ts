import type { GraphEdge, GraphNode } from '../types/pipeline.types.ts'
import type { WarehouseTable } from '../../datasets/services/datasets.service.ts'

export type AggFn = 'sum' | 'count' | 'avg' | 'min' | 'max'
export const AGG_FNS: readonly AggFn[] = ['sum', 'count', 'avg', 'min', 'max']
export type ModelKind = 'dim' | 'fact' | 'mart'
export const MODEL_KINDS: readonly ModelKind[] = ['dim', 'fact', 'mart']

export interface Measure {
  readonly column: string
  readonly fn: AggFn
  readonly as: string
}

export function parseConfig(configJson: string): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(configJson)
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export const str = (cfg: Record<string, unknown>, key: string): string =>
  typeof cfg[key] === 'string' ? (cfg[key] as string) : ''

export const strList = (cfg: Record<string, unknown>, key: string): string[] => {
  const v = cfg[key]
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

export function measures(cfg: Record<string, unknown>): Measure[] {
  const v = cfg.measures
  if (!Array.isArray(v)) return []
  return v.flatMap((m): Measure[] => {
    if (!m || typeof m !== 'object') return []
    const r = m as Record<string, unknown>
    const fn = AGG_FNS.find((f) => f === r.fn) ?? 'sum'
    return [{ column: str(r, 'column'), fn, as: str(r, 'as') }]
  })
}

export function withConfig(cfg: Record<string, unknown>, patch: Record<string, unknown>): string {
  return JSON.stringify({ ...cfg, ...patch })
}

/** Column names of a warehouse table; empty when the catalog has none recorded yet. */
export function tableColumns(table: WarehouseTable | undefined): string[] {
  if (!table) return []
  try {
    const v: unknown = JSON.parse(table.columns_json)
    if (!Array.isArray(v)) return []
    return v.flatMap((c) =>
      c && typeof c === 'object' && typeof (c as { name?: unknown }).name === 'string'
        ? [(c as { name: string }).name]
        : [],
    )
  } catch {
    return []
  }
}

/** Walks edges backwards from `nodeId` and returns the source ids of every upstream source node. */
export function upstreamSourceIds(
  nodeId: string,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
): string[] {
  const seen = new Set<string>()
  const found: string[] = []
  const queue = [nodeId]
  while (queue.length > 0) {
    const cur = queue.shift() as string
    if (seen.has(cur)) continue
    seen.add(cur)
    const node = nodes.find((n) => n.id === cur)
    if (node?.type.startsWith('source.')) {
      const sid = str(parseConfig(node.config_json), 'source_id')
      if (sid) found.push(sid)
    }
    for (const e of edges) if (e.to === cur) queue.push(e.from)
  }
  return found
}

/** Columns the node can see from the tables its upstream sources landed. */
export function upstreamColumns(
  nodeId: string,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  tables: readonly WarehouseTable[],
): string[] {
  const ids = new Set(upstreamSourceIds(nodeId, nodes, edges))
  const cols = tables
    .filter((t) => t.origin_kind === 'source' && ids.has(t.origin_id))
    .flatMap(tableColumns)
  return Array.from(new Set(cols))
}
