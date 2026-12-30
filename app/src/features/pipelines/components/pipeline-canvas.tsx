import '@xyflow/react/dist/style.css'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  checkEdgeCompatibility,
  layerBadgeClass,
  layerForNodeType,
} from '../services/graph-checks.ts'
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
  GraphEdge,
  GraphNode,
  NodeTypeSpec,
  PipelineGraph,
  RunNodeStatus,
  ValidationIssue,
} from '../types/pipeline.types.ts'

interface PipelineCanvasProps {
  readonly workspaceId: string
  readonly pipelineId: string
  readonly nodeTypes: readonly NodeTypeSpec[]
  readonly initialGraph: PipelineGraph
  readonly runNodes: readonly RunNodeStatus[]
  readonly onRunStarted: (runId: string) => void
}

const DEFAULT_SCHEDULE = {
  cron: '0 6 * * *',
  timezone: 'Asia/Ho_Chi_Minh',
  catch_up: 'latest_only',
  max_concurrency: 1,
  timeout_seconds: 300,
}

export default function PipelineCanvas({
  workspaceId,
  pipelineId,
  nodeTypes,
  initialGraph,
  runNodes,
  onRunStarted,
}: PipelineCanvasProps) {
  const { t } = useTranslation()
  const [graph, setGraph] = useState<PipelineGraph>(initialGraph)
  const [history, setHistory] = useState<PipelineGraph[]>([])
  const [future, setFuture] = useState<PipelineGraph[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(initialGraph.nodes[0]?.id ?? null)
  const [connectTarget, setConnectTarget] = useState('')
  const [issues, setIssues] = useState<readonly ValidationIssue[]>([])
  const [dryRun, setDryRun] = useState<readonly DryRunNode[]>([])
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Schedule editor state
  const [cron, setCron] = useState(initialGraph.schedule.cron || DEFAULT_SCHEDULE.cron)
  const [timezone, setTimezone] = useState(
    initialGraph.schedule.timezone || DEFAULT_SCHEDULE.timezone,
  )
  const [catchUp, setCatchUp] = useState(initialGraph.schedule.catch_up || 'latest_only')

  const commitGraph = useCallback(
    (next: PipelineGraph) => {
      setHistory((prev) => [...prev.slice(-19), graph])
      setFuture([])
      setGraph(next)
      void savePipelineDraft(workspaceId, pipelineId, next)
        .then(() => setStatusMsg(t('pipelines.autosaved')))
        .catch(() => {})
    },
    [graph, pipelineId, t, workspaceId],
  )

  const handleUndo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setFuture((f) => [graph, ...f])
    setGraph(prev)
  }

  const handleRedo = () => {
    const next = future[0]
    if (!next) return
    setFuture((f) => f.slice(1))
    setHistory((h) => [...h, graph])
    setGraph(next)
  }

  const addNode = (spec: NodeTypeSpec) => {
    let seq = graph.nodes.length + 1
    while (graph.nodes.some((n) => n.id === `n_${seq}`)) seq += 1
    const id = `n_${seq}`
    const x = 40 + graph.nodes.length * 240
    const node: GraphNode = {
      id,
      type: spec.type,
      config_json: '{}',
      position: { x, y: 60 },
    }
    commitGraph({ ...graph, nodes: [...graph.nodes, node] })
    setSelectedId(id)
  }

  const deleteSelectedNode = () => {
    if (!selectedId) return
    commitGraph({
      ...graph,
      nodes: graph.nodes.filter((n) => n.id !== selectedId),
      edges: graph.edges.filter((e) => e.from !== selectedId && e.to !== selectedId),
    })
    setSelectedId(null)
  }

  const tryAddEdge = useCallback(
    (from: string, to: string) => {
      const fromNode = graph.nodes.find((n) => n.id === from)
      const toNode = graph.nodes.find((n) => n.id === to)
      if (!fromNode || !toNode) return
      const check = checkEdgeCompatibility(fromNode, toNode, nodeTypes, graph.edges)
      if (!check.ok) {
        if (check.reason === 'layer_violation') {
          setErrorMsg(t('pipelines.layerViolation', { from: check.fromLayer, to: check.toLayer }))
        } else if (check.reason === 'schema_mismatch') {
          setErrorMsg(t('pipelines.schemaMismatch', { column: check.missingColumn ?? '' }))
        } else {
          setErrorMsg(t('errors.generic'))
        }
        return
      }
      setErrorMsg(null)
      const exists = graph.edges.some((e) => e.from === from && e.to === to)
      if (!exists) {
        commitGraph({ ...graph, edges: [...graph.edges, { from, to } as GraphEdge] })
      }
    },
    [commitGraph, graph, nodeTypes, t],
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      if (connection.source && connection.target) {
        tryAddEdge(connection.source, connection.target)
      }
    },
    [tryAddEdge],
  )

  const flowNodes: Node[] = useMemo(
    () =>
      graph.nodes.map((n) => {
        const layer = layerForNodeType(n.type, nodeTypes)
        const rn = runNodes.find((r) => r.node_id === n.id)
        return {
          id: n.id,
          position: { x: n.position.x, y: n.position.y },
          data: {
            label: `${n.type} (${t(`pipelines.layers.${layer}`)})${rn ? ` · ${rn.state}` : ''}`,
          },
          selected: n.id === selectedId,
          className: `rounded-xl border px-3 py-2 text-xs font-semibold shadow-sm ${layerBadgeClass(layer)}`,
        }
      }),
    [graph.nodes, nodeTypes, runNodes, selectedId, t],
  )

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

  const selectedNode = graph.nodes.find((n) => n.id === selectedId) ?? null
  const selectedSpec = selectedNode
    ? (nodeTypes.find((s) => s.type === selectedNode.type) ?? null)
    : null

  const updateSelectedConfig = (jsonText: string) => {
    if (!selectedId) return
    commitGraph({
      ...graph,
      nodes: graph.nodes.map((n) => (n.id === selectedId ? { ...n, config_json: jsonText } : n)),
    })
  }

  const handleValidate = async () => {
    setBusy(true)
    setErrorMsg(null)
    try {
      const res = await validatePipelineDraft(workspaceId, pipelineId, graph)
      setIssues(res.issues)
      setStatusMsg(res.valid ? t('pipelines.validOk') : `${res.issues.length} issue(s)`)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const handleDryRun = async () => {
    setBusy(true)
    setErrorMsg(null)
    try {
      await savePipelineDraft(workspaceId, pipelineId, graph)
      const rows = await dryRunPipeline(workspaceId, pipelineId)
      setDryRun(rows)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const handlePublish = async () => {
    setBusy(true)
    setErrorMsg(null)
    try {
      await savePipelineDraft(workspaceId, pipelineId, graph)
      const res = await publishPipeline(workspaceId, pipelineId)
      setStatusMsg(t('pipelines.publishedOk', { version: res.version }))
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const handleRunNow = async () => {
    setBusy(true)
    setErrorMsg(null)
    try {
      const res = await startGraphRun(workspaceId, pipelineId)
      setStatusMsg(t('pipelines.runStarted', { id: res.id }))
      onRunStarted(res.id)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const handleSaveSchedule = async () => {
    setBusy(true)
    try {
      await saveCronSchedule(workspaceId, pipelineId, {
        cron,
        timezone,
        catch_up: catchUp,
        enabled: true,
      })
      setStatusMsg(t('pipelines.autosaved'))
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('errors.generic'))
    } finally {
      setBusy(false)
    }
  }

  const families = Array.from(new Set(nodeTypes.map((n) => n.family)))

  return (
    <div className="grid gap-4">
      {/* Toolbar */}
      <div className="d-card flex flex-wrap items-center gap-2 p-3">
        <button
          type="button"
          onClick={handleUndo}
          disabled={history.length === 0}
          className="d-btn d-btn-quiet text-xs"
        >
          {t('pipelines.undo')}
        </button>
        <button
          type="button"
          onClick={handleRedo}
          disabled={future.length === 0}
          className="d-btn d-btn-quiet text-xs"
        >
          {t('pipelines.redo')}
        </button>
        <button
          type="button"
          onClick={() => void handleValidate()}
          disabled={busy}
          className="d-btn d-btn-quiet text-xs"
        >
          {t('pipelines.validate')}
        </button>
        <button
          type="button"
          onClick={() => void handleDryRun()}
          disabled={busy}
          className="d-btn d-btn-quiet text-xs"
        >
          {t('pipelines.dryRun')}
        </button>
        <button
          type="button"
          onClick={() => void handlePublish()}
          disabled={busy}
          className="d-btn d-btn-primary text-xs"
        >
          {t('pipelines.publish')}
        </button>
        <button
          type="button"
          onClick={() => void handleRunNow()}
          disabled={busy}
          className="d-btn d-btn-primary text-xs"
        >
          {t('pipelines.runNow')}
        </button>
        {statusMsg ? <span className="d-muted ml-auto text-xs">{statusMsg}</span> : null}
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl border border-[#dc2626]/35 bg-[#dc2626]/10 px-3.5 py-2 text-xs font-medium text-[#b91c1c] dark:text-[#fecaca]"
        >
          {errorMsg}
        </div>
      ) : null}

      {issues.length > 0 ? (
        <ul className="m-0 grid list-none gap-1.5 rounded-xl border border-[#d97706]/35 bg-[#d97706]/10 p-3 text-xs">
          {issues.map((iss, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => iss.node_id && setSelectedId(iss.node_id)}
                className="cursor-pointer border-0 bg-transparent p-0 text-left font-medium underline"
              >
                {iss.node_id ? `[${iss.node_id}] ` : ''}
                {iss.message}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {/* 3-pane builder: Palette | Canvas | Parameter panel */}
      <div className="grid gap-3 lg:grid-cols-[200px_1fr_250px]">
        <aside className="d-card grid max-h-[460px] content-start gap-3 overflow-y-auto p-3">
          <h3 className="m-0 text-xs font-bold uppercase tracking-wider">
            {t('pipelines.palette')}
          </h3>
          {families.map((fam) => (
            <div key={fam} className="grid gap-1">
              <p className="d-muted m-0 text-[10px] font-bold uppercase">{fam}</p>
              {nodeTypes
                .filter((s) => s.family === fam)
                .map((spec) => (
                  <button
                    key={spec.type}
                    type="button"
                    onClick={() => addNode(spec)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold ${layerBadgeClass(spec.layer)}`}
                  >
                    {spec.display_name}
                  </button>
                ))}
            </div>
          ))}
        </aside>

        <div className="d-card h-[460px] overflow-hidden p-0">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            onConnect={onConnect}
            onNodeClick={(_e, node) => setSelectedId(node.id)}
            fitView
          >
            <Background />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>

        <aside className="d-card grid content-start gap-3 p-3">
          <h3 className="m-0 text-xs font-bold uppercase tracking-wider">
            {t('pipelines.params')}
          </h3>
          {selectedNode ? (
            <div className="grid gap-2.5 text-xs">
              <p className="m-0 font-bold">{selectedSpec?.display_name ?? selectedNode.type}</p>
              <p className="d-muted m-0 text-[11px]">{selectedSpec?.description}</p>
              <label className="grid gap-1 font-semibold">
                JSON config
                <textarea
                  rows={5}
                  value={selectedNode.config_json}
                  onChange={(e) => updateSelectedConfig(e.target.value)}
                  className="d-input font-mono text-[11px]"
                />
              </label>
              <label className="grid gap-1 font-semibold">
                {t('pipelines.connectLabel')}
                <div className="flex gap-1.5">
                  <select
                    value={connectTarget}
                    onChange={(e) => setConnectTarget(e.target.value)}
                    className="d-input min-w-0 flex-1 text-xs"
                  >
                    <option value="">--</option>
                    {graph.nodes
                      .filter((n) => n.id !== selectedNode.id)
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.id} ({n.type})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={!connectTarget}
                    onClick={() => connectTarget && tryAddEdge(selectedNode.id, connectTarget)}
                    className="d-btn d-btn-quiet text-xs"
                  >
                    +
                  </button>
                </div>
              </label>
              <button
                type="button"
                onClick={deleteSelectedNode}
                className="d-btn d-btn-quiet text-xs"
              >
                {t('pipelines.deleteNode')}
              </button>
            </div>
          ) : (
            <p className="d-muted m-0 text-xs">{t('pipelines.noSelection')}</p>
          )}

          <hr className="my-1 border-[var(--d-line)]" />
          <div className="grid gap-2 text-xs">
            <h4 className="m-0 text-xs font-bold uppercase">{t('pipelines.scheduleTitle')}</h4>
            <select
              value={cron}
              onChange={(e) => setCron(e.target.value)}
              className="d-input text-xs"
            >
              <option value="0 * * * *">Every hour</option>
              <option value="0 6 * * *">Daily at 06:00</option>
              <option value="0 0 * * *">Daily at midnight</option>
              <option value="0 6 * * 1">Weekly Monday 06:00</option>
            </select>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              aria-label={t('pipelines.timezone')}
              className="d-input text-xs"
            />
            <select
              value={catchUp}
              onChange={(e) => setCatchUp(e.target.value)}
              className="d-input text-xs"
            >
              <option value="latest_only">latest_only</option>
              <option value="none">none</option>
              <option value="all_within(24h)">all_within(24h)</option>
            </select>
            <button
              type="button"
              onClick={() => void handleSaveSchedule()}
              className="d-btn d-btn-quiet text-xs"
            >
              {t('pipelines.saveSchedule')}
            </button>
          </div>
        </aside>
      </div>

      {dryRun.length > 0 ? (
        <section className="d-card grid gap-2 p-4 text-xs">
          <h3 className="m-0 text-sm font-bold">{t('pipelines.dryRun')}</h3>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {dryRun.map((d) => (
              <div key={d.node_id} className="rounded-xl border border-[var(--d-line)] p-2.5">
                <p className="m-0 font-bold">{d.node_id}</p>
                <p className="d-muted m-0">{d.node_type}</p>
                <p className="m-0 mt-1 tabular-nums">{d.estimated_rows} rows</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
