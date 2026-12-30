import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from '../../../app/providers/workspace-provider.tsx'
import { keys } from '../../../lib/query/keys.ts'
import '../../../styles/pipelines.css'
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

const IDEAS = ['revenue', 'customers', 'ads'] as const
const STAGES = ['get', 'clean', 'save'] as const
const STAGE_GLYPHS = { get: '⤓', clean: '✦', save: '▦' }

function parseGraph(raw: string | undefined): PipelineGraph {
  if (!raw) return EMPTY_GRAPH
  try {
    const graph = JSON.parse(raw) as Partial<PipelineGraph>
    return {
      nodes: graph.nodes ?? [],
      edges: graph.edges ?? [],
      schedule: { ...EMPTY_GRAPH.schedule, ...graph.schedule },
    }
  } catch {
    return EMPTY_GRAPH
  }
}

export function PipelinesPage() {
  const { t } = useTranslation()
  const { workspaceId } = useWorkspace()
  const qc = useQueryClient()
  const [newName, setNewName] = useState('')
  const [naming, setNaming] = useState(false)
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
  // The canvas owns the draft once loaded, so it is read fresh on every opening.
  const draftQuery = useQuery({
    queryKey: keys.pipelineDraft(workspaceId ?? '', activePipelineId ?? ''),
    queryFn: () => readPipelineDraft(workspaceId ?? '', activePipelineId ?? ''),
    enabled: workspaceId !== null && activePipelineId !== null,
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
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
      setNaming(false)
      setActivePipelineId(res.id)
      setActiveRunId(null)
      void qc.invalidateQueries({ queryKey: keys.pipelines(workspaceId ?? '') })
    },
  })

  if (!workspaceId) return null

  const pipelines = pipelinesQuery.data ?? []
  const active = pipelines.find((p) => p.id === activePipelineId)
  const runs = runsQuery.data ?? []
  const fallbackName = t('pipelines.defaultName', { n: pipelines.length + 1 })

  const creator = (
    <form
      className="pl-create"
      onSubmit={(e) => {
        e.preventDefault()
        createMutation.mutate(newName.trim() || fallbackName)
      }}
    >
      <div className="pl-chips">
        {IDEAS.map((idea) => (
          <button
            key={idea}
            type="button"
            className="pl-chip"
            aria-pressed={newName === t(`pipelines.ideas.${idea}`)}
            onClick={() => setNewName(t(`pipelines.ideas.${idea}`))}
          >
            {t(`pipelines.ideas.${idea}`)}
          </button>
        ))}
      </div>
      <div className="pl-create-row">
        <input
          className="pl-input"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          aria-label={t('pipelines.name')}
          placeholder={fallbackName}
        />
        <button type="submit" className="pl-btn pl-btn-go" disabled={createMutation.isPending}>
          {t('pipelines.create')}
        </button>
      </div>
      {createMutation.isError ? (
        <p role="alert" className="pl-alert">
          {createMutation.error.message || t('errors.generic')}
        </p>
      ) : null}
    </form>
  )

  return (
    <div className="pl-page">
      <header className="pl-head">
        <div>
          <h1>{t('pipelines.title')}</h1>
          <p>{t('pipelines.subtitle')}</p>
        </div>
        {pipelines.length > 0 ? (
          <button type="button" className="pl-btn pl-btn-go" onClick={() => setNaming((v) => !v)}>
            {t('pipelines.create')}
          </button>
        ) : null}
      </header>

      {pipelinesQuery.isSuccess && pipelines.length === 0 ? (
        <section className="pl-stage">
          <ol>
            {STAGES.map((stage) => (
              <li key={stage}>
                <i className="pl-glyph" data-group={stage} aria-hidden="true">
                  {STAGE_GLYPHS[stage]}
                </i>
                <b>{t(`pipelines.groups.${stage}`)}</b>
              </li>
            ))}
          </ol>
          <h2>{t('pipelines.emptyTitle')}</h2>
          <p>{t('pipelines.emptyDetail')}</p>
          {creator}
        </section>
      ) : null}

      {naming && pipelines.length > 0 ? <section className="pl-card">{creator}</section> : null}

      {pipelines.length > 0 ? (
        <div className="pl-list">
          {pipelines.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={activePipelineId === p.id}
              onClick={() => {
                setActivePipelineId(p.id)
                setActiveRunId(null)
              }}
            >
              <b>{p.name}</b>
              <small data-on={p.schedule_enabled}>
                {t(p.schedule_enabled ? 'pipelines.automatic' : 'pipelines.manual')}
              </small>
            </button>
          ))}
        </div>
      ) : null}

      {activePipelineId ? (
        <>
          <div className="md:hidden">
            <p className="pl-card pl-hint">{t('pipelines.mobileReadOnly')}</p>
          </div>
          <div className="hidden md:block">
            {draftQuery.isPending ? (
              <p className="pl-card pl-hint">{t('pipelines.loading')}</p>
            ) : (
              <Suspense fallback={<p className="pl-card pl-hint">{t('pipelines.loading')}</p>}>
                <PipelineCanvas
                  key={activePipelineId}
                  workspaceId={workspaceId}
                  pipelineId={activePipelineId}
                  nodeTypes={nodeTypesQuery.data ?? []}
                  initialGraph={parseGraph(draftQuery.data?.graph_json)}
                  scheduleEnabled={active?.schedule_enabled ?? false}
                  runNodes={runNodesQuery.data ?? []}
                  onRunStarted={(id) => {
                    setActiveRunId(id)
                    void qc.invalidateQueries({
                      queryKey: keys.pipelineRuns(workspaceId, activePipelineId),
                    })
                  }}
                  onScheduleSaved={() =>
                    void qc.invalidateQueries({ queryKey: keys.pipelines(workspaceId) })
                  }
                />
              </Suspense>
            )}
          </div>

          <section className="pl-card">
            <h3>{t('pipelines.liveRunTitle')}</h3>
            {runs.length === 0 ? (
              <p className="pl-hint">{t('pipelines.noRuns')}</p>
            ) : (
              <ul className="pl-runs">
                {runs.slice(0, 8).map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-pressed={activeRunId === r.id}
                      onClick={() => setActiveRunId(r.id)}
                    >
                      <time dateTime={r.created_at}>{formatTime(r.created_at)}</time>
                      <b data-state={r.state}>
                        {t(`pipelines.states.${r.state}`, { defaultValue: r.state })}
                      </b>
                      <span>{t('pipelines.rows', { count: r.rows_copied })}</span>
                    </button>
                    {r.failure_reason ? <p>{r.failure_reason}</p> : null}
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

function formatTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}
