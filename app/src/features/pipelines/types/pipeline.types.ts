export type PipelineLayer = 'bronzes' | 'silvers' | 'golds' | 'reports' | 'none'

export interface GraphPosition {
  readonly x: number
  readonly y: number
}

export interface GraphNode {
  readonly id: string
  readonly type: string
  readonly config_json: string
  readonly position: GraphPosition
}

export interface GraphEdge {
  readonly from: string
  readonly to: string
}

export interface GraphSchedule {
  readonly cron: string
  readonly timezone: string
  readonly catch_up: string
  readonly max_concurrency: number
  readonly timeout_seconds: number
}

export interface PipelineGraph {
  readonly nodes: readonly GraphNode[]
  readonly edges: readonly GraphEdge[]
  readonly schedule: GraphSchedule
}

export interface NodeTypeSpec {
  readonly type: string
  readonly family: string
  readonly layer: PipelineLayer
  readonly display_name: string
  readonly supported: boolean
  readonly config_schema_json: string
  readonly description: string
}

export interface ValidationIssue {
  readonly node_id: string
  readonly code: string
  readonly message: string
}

export interface PipelineSummary {
  readonly id: string
  readonly name: string
  readonly source_id: string
  readonly schedule_seconds: number
  readonly schedule_enabled: boolean
}

export interface PipelineRunSummary {
  readonly id: string
  readonly state: string
  readonly created_at: string
  readonly failure_reason: string
  readonly rows_copied: number
}

export interface RunNodeStatus {
  readonly node_id: string
  readonly state: string
  readonly rows_out: number
  readonly message: string
}

export interface DryRunNode {
  readonly node_id: string
  readonly node_type: string
  readonly layer: string
  readonly estimated_rows: number
  readonly sample_rows: readonly (readonly string[])[]
}
