import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { keys } from '../../../lib/query/keys.ts'
import {
  createPipeline,
  listNodeTypes,
  listPipelineRuns,
  listPipelines,
  listRunNodes,
  readPipelineDraft,
} from '../services/pipelines.service.ts'
import type { PipelineGraph } from '../types/pipeline.types.ts'

// Lazy-load @xyflow/react canvas chunk so the main entry bundle stays lean.
const PipelineCanvas = lazy(() => import('../components/pipeline-canvas.tsx'))

const EMPTY_GRAPH: PipelineGraph = {
  nodes: [],
  edges: [],
  schedule: {
    cron: '0 6 * * *',
    timezone: 'Asia/Ho_Chi_Minh',
    catch_up: 'latest_only',
    max_concurrency: 1,
    timeout_seconds: 300,
  },
}

export function PipelinesPage() {
  const { t } = useTranslation()
  const { workspaceId } = useWorkspace()
  const qc = useQueryClient()
  const [newName, setNewName] = useState('')
  const [activePipelineId, setActivePipelineId] = useState<string | null>(null)
  const [activeRunId, setActiveRunId] = useState<string | null>(null)

  const pipelinesQuery = useQuery({
    queryKey: keys.pipelines(workspaceId ?? ''),
    queryFn: () => listPipelines(workspaceId ?? ''),
    enabled: workspaceId !== null,
  })
  const nodeTypesQuery = useQuery({
    queryKey: keys.pipelineNodeTypes,
    queryFn: listNodeTypes,
    staleTime: 300_000,
  })
  const draftQuery = useQuery({
    queryKey: keys.pipelineDraft(workspaceId ?? '', activePipelineId ?? ''),
    queryFn: () => readPipelineDraft(workspaceId ?? '', activePipelineId ?? ''),
    enabled: workspaceId !== null && activePipelineId !== null,
    retry: false,
  })
  const runsQuery = useQuery({
    queryKey: keys.pipelineRuns(workspaceId ?? '', activePipelineId ?? ''),
    queryFn: () => listPipelineRuns(workspaceId ?? '', activePipelineId ?? ''),
    enabled: workspaceId !== null && activePipelineId !== null,
  })
  const runNodesQuery = useQuery({
    queryKey: keys.runNodes(workspaceId ?? '', activeRunId ?? ''),
    queryFn: () => listRunNodes(workspaceId ?? '', activeRunId ?? ''),
    enabled: workspaceId !== null && activeRunId !== null,
  })

  const createMutation = useMutation({
    mutationFn: (name: string) => createPipeline(workspaceId ?? '', name),
    onSuccess: (res) => {
      setNewName('')
      setActivePipelineId(res.id)
      void qc.invalidateQueries({ queryKey: keys.pipelines(workspaceId ?? '') })
    },
  })

  if (!workspaceId) return null

  const parsedGraph: PipelineGraph = (() => {
    const raw = draftQuery.data?.graph_json
    if (!raw) return EMPTY_GRAPH
    try {
      return JSON.parse(raw) as PipelineGraph
    } catch {
      return EMPTY_GRAPH
    }
  })()

  return (
    <div className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="m-0 text-2xl font-extrabold tracking-tight">{t('pipelines.title')}</h1>
          <p className="d-muted m-0 mt-1 text-sm">{t('pipelines.subtitle')}</p>
        </div>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (newName.trim()) createMutation.mutate(newName.trim())
          }}
        >
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('pipelines.namePlaceholder')}
            className="d-input text-xs"
          />
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="d-btn d-btn-primary text-xs"
          >
            {t('pipelines.create')}
          </button>
        </form>
      </div>

      {/* Pipeline list */}
      {(pipelinesQuery.data ?? []).length === 0 ? (
        <section className="d-card grid justify-items-center gap-2 py-12 text-center">
          <h2 className="m-0 text-lg font-bold">{t('pipelines.emptyTitle')}</h2>
          <p className="d-muted m-0 max-w-md text-sm">{t('pipelines.emptyDetail')}</p>
        </section>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {(pipelinesQuery.data ?? []).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setActivePipelineId(p.id)
                setActiveRunId(null)
              }}
              className={`d-card flex cursor-pointer flex-col items-start gap-1 p-4 text-left ${
                activePipelineId === p.id ? 'ring-2 ring-[var(--d-accent)]' : ''
              }`}
            >
              <span className="text-sm font-bold">{p.name}</span>
              <span className="d-muted text-xs">{p.schedule_enabled ? 'Scheduled' : 'Manual'}</span>
            </button>
          ))}
        </div>
      )}

      {/* Mobile read-only notice (< 768px) */}
      {activePipelineId ? (
        <>
          <div className="rounded-xl border border-[var(--d-line)] px-4 py-3 text-xs md:hidden">
            {t('pipelines.mobileReadOnly')}
          </div>
          <div className="hidden md:block">
            <Suspense fallback={<div className="d-card p-6 text-xs">Loading builder…</div>}>
              <PipelineCanvas
                key={activePipelineId}
                workspaceId={workspaceId}
                pipelineId={activePipelineId}
                nodeTypes={nodeTypesQuery.data ?? []}
                initialGraph={parsedGraph}
                runNodes={runNodesQuery.data ?? []}
                onRunStarted={(id) => {
                  setActiveRunId(id)
                  void qc.invalidateQueries({
                    queryKey: keys.pipelineRuns(workspaceId, activePipelineId),
                  })
                }}
              />
            </Suspense>
          </div>

          <section className="d-card grid gap-2 p-4 text-xs">
            <h3 className="m-0 text-sm font-bold">{t('pipelines.liveRunTitle')}</h3>
            {(runsQuery.data ?? []).length === 0 ? (
              <p className="d-muted m-0">{t('pipelines.noRuns')}</p>
            ) : (
              <ul className="m-0 grid list-none gap-1.5 p-0">
                {(runsQuery.data ?? []).slice(0, 8).map((r) => (
                  <li
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--d-line)] pb-1.5 last:border-0"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveRunId(r.id)}
                      className="cursor-pointer border-0 bg-transparent p-0 font-mono text-xs underline"
                    >
                      {r.id.slice(0, 12)}
                    </button>
                    <span className="font-semibold">{r.state}</span>
                    <span className="d-muted tabular-nums">{r.rows_copied} rows</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}
