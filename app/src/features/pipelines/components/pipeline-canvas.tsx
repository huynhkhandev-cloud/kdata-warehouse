import '@xyflow/react/dist/style.css'
import {
  Background,
  Controls,
  ReactFlow,
  useNodesState,
  type Connection,
  type Edge,
  type ReactFlowInstance,
} from '@xyflow/react'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { listWarehouseTables } from '../../datasets/services/datasets.service.ts'
import { keys } from '../../../lib/query/keys.ts'
import { measures, parseConfig, str, strList } from '../lib/node-config.ts'
import {
  STEPS,
  STEP_GROUPS,
  isReady,
  isSourceType,
  sourceTable,
  stepInfo,
  stepKey,
  type StepInfo,
} from '../lib/steps.ts'
import { checkEdgeCompatibility } from '../services/graph-checks.ts'
import {
  dryRunPipeline,
  publishPipeline,
  saveCronSchedule,
  savePipelineDraft,
  startGraphRun,
  validatePipelineDraft,
} from '../services/pipelines.service.ts'
import type {
  DryRunNode,
  GraphNode,
  GraphSchedule,
  NodeTypeSpec,
  PipelineGraph,
  RunNodeStatus,
  ValidationIssue,
} from '../types/pipeline.types.ts'
import { FlowNode, type StepFlowNode } from './flow-node.tsx'
import NodeConfigForm from './node-config-form.tsx'
import { Picker } from './picker.tsx'
import { ScheduleCard } from './schedule-card.tsx'

interface PipelineCanvasProps {
  readonly workspaceId: string
  readonly pipelineId: string
  readonly nodeTypes: readonly NodeTypeSpec[]
  readonly initialGraph: PipelineGraph
  readonly scheduleEnabled: boolean
  readonly runNodes: readonly RunNodeStatus[]
  readonly onRunStarted: (runId: string) => void
  readonly onScheduleSaved: () => void
}

const NODE_TYPES = { step: FlowNode }
const DRAG_TYPE = 'application/x-kdata-step'
const STEP_GAP = 260

export default function PipelineCanvas({
  workspaceId,
  pipelineId,
  nodeTypes,
  initialGraph,
  scheduleEnabled,
  runNodes,
  onRunStarted,
  onScheduleSaved,
}: PipelineCanvasProps) {
  const { t } = useTranslation()
  const [graph, setGraph] = useState<PipelineGraph>(initialGraph)
  const [history, setHistory] = useState<PipelineGraph[]>([])
  const [future, setFuture] = useState<PipelineGraph[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(initialGraph.nodes[0]?.id ?? null)
  const [issues, setIssues] = useState<readonly ValidationIssue[]>([])
  const [dryRun, setDryRun] = useState<readonly DryRunNode[]>([])
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [flow, setFlow] = useState<ReactFlowInstance<StepFlowNode> | null>(null)
  const tablesQuery = useQuery({
    queryKey: keys.warehouseTables(workspaceId),
    queryFn: () => listWarehouseTables(workspaceId),
  })
  const tables = useMemo(() => tablesQuery.data ?? [], [tablesQuery.data])

  const save = useCallback(
    (next: PipelineGraph) => {
      setGraph(next)
      void savePipelineDraft(workspaceId, pipelineId, next)
        .then(() => setStatusMsg(t('pipelines.autosaved')))
        .catch(() => setErrorMsg(t('pipelines.saveFailed')))
    },
    [pipelineId, t, workspaceId],
  )

  const commit = useCallback(
    (next: PipelineGraph) => {
      setHistory((prev) => [...prev.slice(-19), graph])
      setFuture([])
      setErrorMsg(null)
      setIssues([])
      setDryRun([])
      save(next)
    },
    [graph, save],
  )

  const undo = () => {
    const prev = history.at(-1)
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setFuture((f) => [graph, ...f])
    save(prev)
  }
  const redo = () => {
    const next = future[0]
    if (!next) return
    setFuture((f) => f.slice(1))
    setHistory((h) => [...h, graph])
    save(next)
  }

  const nameOf = useCallback(
    (node: GraphNode) => t(`pipelines.steps.${stepKey(node.type)}.name`),
    [t],
  )

  const detailOf = useCallback(
    (node: GraphNode): string => {
      if (!isReady(node)) return t('pipelines.needsSetup')
      const cfg = parseConfig(node.config_json)
      if (isSourceType(node.type)) {
        const table = sourceTable(node, tables)
        return table?.display_name || table?.table_name || t('pipelines.needsSetup')
      }
      if (node.type === 'transform.join') {
        const table = tables.find((x) => x.table_name === str(cfg, 'with_table'))
        return table?.display_name || str(cfg, 'with_table')
      }
      if (node.type === 'transform.aggregate') {
        const parts = measures(cfg).map((m) => `${t(`pipelines.cfg.fns.${m.fn}`)} ${m.column}`)
        return parts.join(', ') || strList(cfg, 'group_by').join(', ')
      }
      if (node.type.startsWith('model.')) return str(cfg, 'name')
      return str(cfg, 'column') || str(cfg, 'from') || strList(cfg, 'keys').join(', ')
    },
    [t, tables],
  )

  const connect = (base: PipelineGraph, from: GraphNode, to: GraphNode): PipelineGraph | null => {
    const check = checkEdgeCompatibility(from, to, nodeTypes, base.edges)
    if (!check.ok || isSourceType(to.type) || from.type.startsWith('model.')) return null
    // A step takes one input, so a new connection replaces the old one.
    return {
      ...base,
      edges: [...base.edges.filter((e) => e.to !== to.id), { from: from.id, to: to.id }],
    }
  }

  const tryConnect = (from: string, to: string) => {
    const a = graph.nodes.find((n) => n.id === from)
    const b = graph.nodes.find((n) => n.id === to)
    if (!a || !b) return
    const next = connect(graph, a, b)
    if (next) commit(next)
    else setErrorMsg(t('pipelines.cannotConnect', { from: nameOf(a), to: nameOf(b) }))
  }

  const addStep = (step: StepInfo, at?: { x: number; y: number }) => {
    let seq = graph.nodes.length + 1
    while (graph.nodes.some((n) => n.id === `n_${seq}`)) seq += 1
    const selected = graph.nodes.find((n) => n.id === selectedId)
    const tail = graph.nodes.filter((n) => !graph.edges.some((e) => e.from === n.id)).at(-1)
    const previous = selected && !selected.type.startsWith('model.') ? selected : tail
    let position =
      at ??
      (previous ? { x: previous.position.x + STEP_GAP, y: previous.position.y } : { x: 40, y: 80 })
    // A second table starts its own row instead of covering an existing card.
    const covers = (n: GraphNode) =>
      Math.abs(n.position.x - position.x) < 200 && Math.abs(n.position.y - position.y) < 80
    while (graph.nodes.some(covers)) position = { x: position.x, y: position.y + 100 }
    const node: GraphNode = { id: `n_${seq}`, type: step.type, config_json: '{}', position }
    const added = { ...graph, nodes: [...graph.nodes, node] }
    commit((previous && !at && connect(added, previous, node)) || added)
    setSelectedId(node.id)
    requestAnimationFrame(() => void flow?.fitView({ padding: 0.25, maxZoom: 1, duration: 300 }))
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    const step = STEPS.find((s) => s.type === e.dataTransfer.getData(DRAG_TYPE))
    if (!step || !flow) return
    e.preventDefault()
    addStep(step, flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }))
  }

  const drawn: StepFlowNode[] = useMemo(
    () =>
      graph.nodes.map((n) => ({
        id: n.id,
        type: 'step',
        position: { ...n.position },
        selected: n.id === selectedId,
        data: {
          glyph: stepInfo(n.type).glyph,
          group: stepInfo(n.type).group,
          title: nameOf(n),
          detail: detailOf(n),
          ready: isReady(n),
          state: runNodes.find((r) => r.node_id === n.id)?.state ?? '',
        },
      })),
    [graph.nodes, selectedId, nameOf, detailOf, runNodes],
  )
  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<StepFlowNode>(drawn)
  useEffect(() => {
    setFlowNodes((prev) => drawn.map((n) => ({ ...prev.find((p) => p.id === n.id), ...n })))
  }, [drawn, setFlowNodes])

  const flowEdges: Edge[] = useMemo(
    () =>
      graph.edges.map((e) => ({
        id: `${e.from}->${e.to}`,
        source: e.from,
        target: e.to,
        animated: true,
      })),
    [graph.edges],
  )

  const selected = graph.nodes.find((n) => n.id === selectedId) ?? null

  const guard = async (work: () => Promise<void>) => {
    setBusy(true)
    setErrorMsg(null)
    setStatusMsg(null)
    try {
      await work()
    } catch (err) {
      setErrorMsg(err instanceof Error && err.message ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  /** Saves and checks the flow; false when some step still needs attention. */
  const check = async (next: PipelineGraph = graph): Promise<boolean> => {
    await savePipelineDraft(workspaceId, pipelineId, next)
    const res = await validatePipelineDraft(workspaceId, pipelineId, next)
    // The server does not check every step's choices, so unfinished steps are listed here too.
    const unfinished = next.nodes
      .filter((n) => !isReady(n) && !res.issues.some((i) => i.node_id === n.id))
      .map((n) => ({ node_id: n.id, code: 'missing_param', message: '' }))
    setIssues([...unfinished, ...res.issues])
    return res.valid && unfinished.length === 0
  }

  const tryRun = () =>
    guard(async () => {
      if (!(await check())) return
      setDryRun(await dryRunPipeline(workspaceId, pipelineId))
      setStatusMsg(t('pipelines.validOk'))
    })

  const runNow = () =>
    guard(async () => {
      if (!(await check())) return
      await publishPipeline(workspaceId, pipelineId)
      const res = await startGraphRun(workspaceId, pipelineId)
      setStatusMsg(t('pipelines.runStarted'))
      onRunStarted(res.id)
    })

  const saveSchedule = (schedule: GraphSchedule, enabled: boolean) =>
    void guard(async () => {
      const next = { ...graph, schedule }
      await savePipelineDraft(workspaceId, pipelineId, next)
      setGraph(next)
      // A schedule runs the last published version, so publish what is on screen first.
      if (enabled) {
        if (!(await check(next))) return
        await publishPipeline(workspaceId, pipelineId)
      }
      await saveCronSchedule(workspaceId, pipelineId, {
        cron: schedule.cron,
        timezone: schedule.timezone,
        catch_up: schedule.catch_up,
        enabled,
      })
      setStatusMsg(t(enabled ? 'pipelines.schedule.saved' : 'pipelines.schedule.stopped'))
      onScheduleSaved()
    })

  const issueText = (issue: ValidationIssue): string => {
    const node = graph.nodes.find((n) => n.id === issue.node_id)
    const message = t(`pipelines.issues.${issue.code}`, { defaultValue: issue.message })
    return node ? `${nameOf(node)}: ${message}` : message
  }

  const offered = STEPS.filter((s) =>
    nodeTypes.some(
      (n) => n.supported && (isSourceType(s.type) ? isSourceType(n.type) : n.type === s.type),
    ),
  )

  return (
    <div className="pl-builder">
      <div className="pl-bar">
        <button type="button" className="pl-btn" onClick={undo} disabled={history.length === 0}>
          {t('pipelines.undo')}
        </button>
        <button type="button" className="pl-btn" onClick={redo} disabled={future.length === 0}>
          {t('pipelines.redo')}
        </button>
        <span role="status">{statusMsg}</span>
        <button
          type="button"
          className="pl-btn"
          onClick={() => void tryRun()}
          disabled={busy || graph.nodes.length === 0}
        >
          {t('pipelines.dryRun')}
        </button>
        <button
          type="button"
          className="pl-btn pl-btn-go"
          onClick={() => void runNow()}
          disabled={busy || graph.nodes.length === 0}
        >
          {t('pipelines.runNow')}
        </button>
      </div>

      {errorMsg ? (
        <p role="alert" className="pl-alert">
          {errorMsg}
        </p>
      ) : null}
      {issues.length > 0 ? (
        <ul className="pl-issues">
          {issues.map((issue, i) => (
            <li key={i}>
              <button type="button" onClick={() => issue.node_id && setSelectedId(issue.node_id)}>
                {issueText(issue)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <nav className="pl-palette" aria-label={t('pipelines.palette')}>
        {STEP_GROUPS.map((group) => (
          <div key={group}>
            <p>{t(`pipelines.groups.${group}`)}</p>
            <div>
              {offered
                .filter((s) => s.group === group)
                .map((step) => (
                  <button
                    key={step.type}
                    type="button"
                    draggable
                    title={t(`pipelines.steps.${stepKey(step.type)}.help`)}
                    onDragStart={(e) => e.dataTransfer.setData(DRAG_TYPE, step.type)}
                    onClick={() => addStep(step)}
                  >
                    <i className="pl-glyph" data-group={group} aria-hidden="true">
                      {step.glyph}
                    </i>
                    {t(`pipelines.steps.${stepKey(step.type)}.name`)}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="pl-work">
        <div className="pl-canvas" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
          {graph.nodes.length === 0 ? <p>{t('pipelines.canvasEmpty')}</p> : null}
          <ReactFlow<StepFlowNode>
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={NODE_TYPES}
            onInit={setFlow}
            onNodesChange={onNodesChange}
            onNodeClick={(_e, node) => setSelectedId(node.id)}
            onNodeDragStop={(_e, moved) =>
              commit({
                ...graph,
                nodes: graph.nodes.map((n) =>
                  n.id === moved.id ? { ...n, position: moved.position } : n,
                ),
              })
            }
            onConnect={(c: Connection) => c.source && c.target && tryConnect(c.source, c.target)}
            onEdgeClick={(_e, edge) =>
              commit({
                ...graph,
                edges: graph.edges.filter((e) => `${e.from}->${e.to}` !== edge.id),
              })
            }
            deleteKeyCode={null}
            fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
            fitView
          >
            <Background gap={22} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <aside className="pl-card pl-panel">
          {selected ? (
            <>
              <header>
                <i
                  className="pl-glyph"
                  data-group={stepInfo(selected.type).group}
                  aria-hidden="true"
                >
                  {stepInfo(selected.type).glyph}
                </i>
                <div>
                  <h3>{nameOf(selected)}</h3>
                  <p>{t(`pipelines.steps.${stepKey(selected.type)}.help`)}</p>
                </div>
              </header>
              <NodeConfigForm
                key={selected.id}
                workspaceId={workspaceId}
                node={selected}
                nodes={graph.nodes}
                edges={graph.edges}
                nodeTypes={nodeTypes}
                onChange={(configJson, type) =>
                  commit({
                    ...graph,
                    nodes: graph.nodes.map((n) =>
                      n.id === selected.id
                        ? { ...n, config_json: configJson, type: type ?? n.type }
                        : n,
                    ),
                  })
                }
              />
              {!selected.type.startsWith('model.') && graph.nodes.length > 1 ? (
                <Picker
                  label={t('pipelines.connectLabel')}
                  value={graph.edges.find((e) => e.from === selected.id)?.to ?? ''}
                  options={graph.nodes
                    .filter((n) => n.id !== selected.id && !isSourceType(n.type))
                    .map((n) => ({ value: n.id, label: nameOf(n), hint: detailOf(n) }))}
                  placeholder={t('pipelines.cfg.choose')}
                  emptyText={t('pipelines.noNext')}
                  onChange={(to) => tryConnect(selected.id, to)}
                />
              ) : null}
              <button
                type="button"
                className="pl-link pl-danger"
                onClick={() => {
                  commit({
                    ...graph,
                    nodes: graph.nodes.filter((n) => n.id !== selected.id),
                    edges: graph.edges.filter(
                      (e) => e.from !== selected.id && e.to !== selected.id,
                    ),
                  })
                  setSelectedId(null)
                }}
              >
                {t('pipelines.deleteNode')}
              </button>
            </>
          ) : (
            <p className="pl-hint">{t('pipelines.noSelection')}</p>
          )}
        </aside>
      </div>

      {dryRun.length > 0 ? (
        <section className="pl-card">
          <h3>{t('pipelines.preview')}</h3>
          <ol className="pl-preview">
            {dryRun.map((d) => {
              const node = graph.nodes.find((n) => n.id === d.node_id)
              return (
                <li key={d.node_id}>
                  <b>{node ? nameOf(node) : d.node_type}</b>
                  <span>{t('pipelines.rows', { count: d.estimated_rows })}</span>
                </li>
              )
            })}
          </ol>
        </section>
      ) : null}

      <ScheduleCard
        schedule={graph.schedule}
        enabled={scheduleEnabled}
        busy={busy}
        onSave={saveSchedule}
      />
    </div>
  )
}
