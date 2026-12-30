import type { GraphEdge, GraphNode, NodeTypeSpec, PipelineLayer } from '../types/pipeline.types.ts'

const LAYER_RANK: Record<PipelineLayer, number> = {
  none: 0,
  bronzes: 1,
  silvers: 2,
  golds: 3,
  reports: 4,
}

export function layerForNodeType(nodeType: string, specs: readonly NodeTypeSpec[]): PipelineLayer {
  const found = specs.find((s) => s.type === nodeType)
  if (found) return found.layer
  if (nodeType.startsWith('source.')) return 'bronzes'
  if (nodeType.startsWith('transform.') || nodeType.startsWith('quality.')) return 'silvers'
  if (nodeType.startsWith('model.')) return 'golds'
  if (nodeType.startsWith('publish.')) return 'reports'
  return 'none'
}

export interface EdgeCheckResult {
  readonly ok: boolean
  readonly reason?: 'layer_violation' | 'schema_mismatch' | 'self_loop'
  readonly fromLayer?: PipelineLayer
  readonly toLayer?: PipelineLayer
  readonly missingColumn?: string
}

function parseCols(configJson: string, key: 'output_columns' | 'required_columns'): string[] {
  try {
    const obj = JSON.parse(configJson) as Record<string, unknown>
    const val = obj[key]
    return Array.isArray(val) ? val.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** Validates one candidate edge for one-way medallion flow and column schema compatibility. */
export function checkEdgeCompatibility(
  fromNode: GraphNode,
  toNode: GraphNode,
  specs: readonly NodeTypeSpec[],
  existingEdges: readonly GraphEdge[],
): EdgeCheckResult {
  void existingEdges
  if (fromNode.id === toNode.id) return { ok: false, reason: 'self_loop' }
  const fromLayer = layerForNodeType(fromNode.type, specs)
  const toLayer = layerForNodeType(toNode.type, specs)
  const fr = LAYER_RANK[fromLayer]
  const tr = LAYER_RANK[toLayer]
  if (fr > 0 && tr > 0 && tr < fr) {
    return { ok: false, reason: 'layer_violation', fromLayer, toLayer }
  }
  const outputs = parseCols(fromNode.config_json, 'output_columns')
  const required = parseCols(toNode.config_json, 'required_columns')
  if (outputs.length > 0 && required.length > 0) {
    const missing = required.find((col) => !outputs.includes(col))
    if (missing) return { ok: false, reason: 'schema_mismatch', missingColumn: missing }
  }
  return { ok: true }
}
