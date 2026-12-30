import type { WarehouseTable } from '../../datasets/services/datasets.service.ts'
import type { GraphEdge, GraphNode, NodeTypeSpec } from '../types/pipeline.types.ts'
import { measures, parseConfig, str, strList, tableColumns } from './node-config.ts'

export type StepGroup = 'get' | 'clean' | 'combine' | 'save'

export interface StepInfo {
  readonly type: string
  readonly group: StepGroup
  readonly glyph: string
}

/** The steps offered to people. The compiler cannot run the other registered node types. */
export const STEPS: readonly StepInfo[] = [
  { type: 'source.postgres', group: 'get', glyph: '⤓' },
  { type: 'transform.filter', group: 'clean', glyph: '▽' },
  { type: 'transform.dedupe', group: 'clean', glyph: '❏' },
  { type: 'transform.rename', group: 'clean', glyph: 'Aa' },
  { type: 'transform.cast', group: 'clean', glyph: '12' },
  { type: 'quality.not_null', group: 'clean', glyph: '✓' },
  { type: 'transform.join', group: 'combine', glyph: '⋈' },
  { type: 'transform.aggregate', group: 'combine', glyph: 'Σ' },
  { type: 'model.dim', group: 'save', glyph: '☰' },
  { type: 'model.fact', group: 'save', glyph: '▦' },
  { type: 'model.mart', group: 'save', glyph: '◔' },
]

export const STEP_GROUPS: readonly StepGroup[] = ['get', 'clean', 'combine', 'save']

export const isSourceType = (type: string): boolean => type.startsWith('source.')

export function stepInfo(type: string): StepInfo {
  if (isSourceType(type)) return { ...STEPS[0], type }
  return STEPS.find((s) => s.type === type) ?? { type, group: 'save', glyph: '•' }
}

/** Translation key of a step; every source type reads as "take a table". */
export const stepKey = (type: string): string =>
  isSourceType(type) ? 'source' : type.replace('.', '_')

/** The config field the compiler reads to find the table, per source type. */
const TABLE_FIELD: Record<string, string> = {
  'source.postgres': 'object_id',
  'source.google_sheets': 'tab',
  'source.firebase': 'collection',
  'source.google_ads': 'report_preset',
  'source.meta_ads': 'report_preset',
  'source.tiktok_ads': 'report_preset',
}

export function sourceChoice(
  table: WarehouseTable,
  sourceKind: string,
  specs: readonly NodeTypeSpec[],
): { type: string; configJson: string } {
  const wanted = `source.${sourceKind}`
  const type = specs.some((s) => s.type === wanted) ? wanted : 'source.postgres'
  const field = TABLE_FIELD[type] ?? 'object_id'
  return {
    type,
    configJson: JSON.stringify({ source_id: table.origin_id, [field]: table.table_name }),
  }
}

export function sourceTable(
  node: GraphNode,
  tables: readonly WarehouseTable[],
): WarehouseTable | undefined {
  const cfg = parseConfig(node.config_json)
  const sourceId = str(cfg, 'source_id')
  const hint = str(cfg, TABLE_FIELD[node.type] ?? 'object_id')
  const own = tables.filter((t) => t.layer === 'bronze' && t.origin_id === sourceId)
  return own.find((t) => t.table_name === hint || t.display_name === hint) ?? own.at(-1)
}

const dataColumns = (table: WarehouseTable | undefined): string[] =>
  tableColumns(table).filter((c) => !c.startsWith('_') && c !== 'tenant_id')

/** Columns a node hands to the next step, following the server's graph compiler. */
export function outputColumns(
  nodeId: string,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  tables: readonly WarehouseTable[],
  seen: ReadonlySet<string> = new Set(),
): string[] {
  const node = nodes.find((n) => n.id === nodeId)
  if (!node || seen.has(nodeId)) return []
  if (isSourceType(node.type)) return dataColumns(sourceTable(node, tables))
  const input = inputColumns(nodeId, nodes, edges, tables, new Set([...seen, nodeId]))
  const cfg = parseConfig(node.config_json)
  if (node.type === 'transform.rename') {
    return input.map((c) => (c === str(cfg, 'from') && str(cfg, 'to') ? str(cfg, 'to') : c))
  }
  if (node.type === 'transform.join') {
    const right = tables.find((t) => t.table_name === str(cfg, 'with_table'))
    const added = dataColumns(right)
      .filter((c) => c !== str(cfg, 'right_key'))
      .map((c) => (input.includes(c) ? `r_${c}` : c))
    return [...input, ...added]
  }
  if (node.type === 'transform.aggregate') {
    const computed = measures(cfg)
      .filter((m) => m.column)
      .map((m) => m.as || `${m.fn}_${m.column}`)
    const grouped = strList(cfg, 'group_by')
    return grouped.length + computed.length > 0 ? [...grouped, ...computed] : input
  }
  return input
}

export function inputColumns(
  nodeId: string,
  nodes: readonly GraphNode[],
  edges: readonly GraphEdge[],
  tables: readonly WarehouseTable[],
  seen: ReadonlySet<string> = new Set(),
): string[] {
  const from = edges.find((e) => e.to === nodeId)?.from
  return from ? outputColumns(from, nodes, edges, tables, seen) : []
}

/** True once a step has every choice it needs. */
export function isReady(node: GraphNode): boolean {
  const cfg = parseConfig(node.config_json)
  const has = (...keys: string[]) => keys.every((k) => str(cfg, k) !== '')
  if (isSourceType(node.type)) return has('source_id')
  switch (node.type) {
    case 'transform.filter':
      return has('column', 'op') && (str(cfg, 'op') === 'not_null' || has('value'))
    case 'transform.dedupe':
      return strList(cfg, 'keys').length > 0
    case 'transform.rename':
      return has('from', 'to')
    case 'transform.cast':
      return has('column', 'to_type')
    case 'quality.not_null':
      return has('column')
    case 'transform.join':
      return has('with_table', 'left_key', 'right_key')
    case 'transform.aggregate':
      return strList(cfg, 'group_by').length + measures(cfg).filter((m) => m.column).length > 0
    case 'model.dim':
      return has('name') && strList(cfg, 'keys').length > 0
    case 'model.fact':
      return has('name', 'grain') && strList(cfg, 'keys').length > 0
    case 'model.mart':
      return has('name')
    default:
      return true
  }
}

/** Turns typed text into a name the warehouse accepts. */
export const safeName = (text: string): string =>
  text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+/, '')
