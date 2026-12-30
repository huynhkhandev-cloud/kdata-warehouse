import { apiFetch } from '../../../lib/api/client.ts'
import type {
  DryRunNode,
  NodeTypeSpec,
  PipelineGraph,
  PipelineRunSummary,
  PipelineSummary,
  RunNodeStatus,
  ValidationIssue,
} from '../types/pipeline.types.ts'

export const listNodeTypes = () =>
  apiFetch<{ node_types: NodeTypeSpec[] }>('/v1/pipelines/node-types').then((r) => r.node_types)

export const listPipelines = (workspaceId: string) =>
  apiFetch<{ pipelines: PipelineSummary[] }>(`/v1/workspaces/${workspaceId}/pipelines`).then(
    (r) => r.pipelines,
  )

export const createPipeline = (workspaceId: string, name: string, sourceId = 'catalog') =>
  apiFetch<{ id: string }>(`/v1/workspaces/${workspaceId}/pipelines`, {
    method: 'POST',
    json: { name, source_id: sourceId },
  })

export const readPipelineDraft = (workspaceId: string, pipelineId: string) =>
  apiFetch<{ pipeline_id: string; graph_json: string; updated_by: string; updated_at: string }>(
    `/v1/workspaces/${workspaceId}/pipelines/${pipelineId}/draft`,
  )

/** The server reads positions as whole numbers; dragging leaves fractions. */
const serializeGraph = (graph: PipelineGraph): string =>
  JSON.stringify({
    ...graph,
    nodes: graph.nodes.map((n) => ({
      ...n,
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
    })),
  })

export const savePipelineDraft = (workspaceId: string, pipelineId: string, graph: PipelineGraph) =>
  apiFetch<void>(`/v1/workspaces/${workspaceId}/pipelines/${pipelineId}/draft`, {
    method: 'PUT',
    json: { graph_json: serializeGraph(graph) },
  })

export const validatePipelineDraft = (
  workspaceId: string,
  pipelineId: string,
  graph?: PipelineGraph,
) =>
  apiFetch<{ valid: boolean; issues: ValidationIssue[] }>(
    `/v1/workspaces/${workspaceId}/pipelines/${pipelineId}/validate`,
    {
      method: 'POST',
      json: { graph_json: graph ? serializeGraph(graph) : '' },
    },
  )

export const publishPipeline = (workspaceId: string, pipelineId: string) =>
  apiFetch<{ version: number }>(`/v1/workspaces/${workspaceId}/pipelines/${pipelineId}/publish`, {
    method: 'POST',
  })

export const dryRunPipeline = (workspaceId: string, pipelineId: string) =>
  apiFetch<{ nodes: DryRunNode[] }>(
    `/v1/workspaces/${workspaceId}/pipelines/${pipelineId}/dry-run`,
    { method: 'POST' },
  ).then((r) => r.nodes)

export const startGraphRun = (workspaceId: string, pipelineId: string) =>
  apiFetch<{ id: string }>(`/v1/workspaces/${workspaceId}/pipelines/${pipelineId}/graph-runs`, {
    method: 'POST',
    headers: { 'idempotency-key': crypto.randomUUID() },
  })

export const listPipelineRuns = (workspaceId: string, pipelineId: string) =>
  apiFetch<{ runs: PipelineRunSummary[] }>(
    `/v1/workspaces/${workspaceId}/pipelines/${pipelineId}/runs`,
  ).then((r) => r.runs)

export const listRunNodes = (workspaceId: string, runId: string) =>
  apiFetch<{ nodes: RunNodeStatus[] }>(`/v1/workspaces/${workspaceId}/runs/${runId}/nodes`).then(
    (r) => r.nodes,
  )

export interface CronScheduleInput {
  readonly cron: string
  readonly timezone: string
  readonly catch_up: string
  readonly max_concurrency?: number
  readonly timeout_seconds?: number
  readonly enabled: boolean
}

export const saveCronSchedule = (
  workspaceId: string,
  pipelineId: string,
  body: CronScheduleInput,
) =>
  apiFetch<{ cron: string; timezone: string; catch_up: string }>(
    `/v1/workspaces/${workspaceId}/pipelines/${pipelineId}/cron-schedule`,
    { method: 'PUT', json: body },
  )
