import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { listWarehouseTables } from '../../datasets/services/datasets.service.ts'
import { listCatalogSources } from '../../sources/services/sources.service.ts'
import { keys } from '../../../lib/query/keys.ts'
import {
  AGG_FNS,
  MODEL_KINDS,
  measures,
  parseConfig,
  str,
  strList,
  tableColumns,
  upstreamColumns,
  withConfig,
  type AggFn,
  type Measure,
} from '../lib/node-config.ts'
import type { GraphEdge, GraphNode } from '../types/pipeline.types.ts'

interface NodeConfigFormProps {
  readonly workspaceId: string
  readonly node: GraphNode
  readonly nodes: readonly GraphNode[]
  readonly edges: readonly GraphEdge[]
  readonly onChange: (configJson: string) => void
}

const MODEL_TYPE: Record<string, string> = {
  dim: 'model.dim',
  fact: 'model.fact',
  mart: 'model.mart',
}

interface PickProps {
  readonly label: string
  readonly value: string
  readonly options: readonly { value: string; label: string }[]
  readonly onChange: (v: string) => void
}

function Pick({ label, value, options, onChange }: PickProps) {
  return (
    <label className="grid gap-1 font-semibold">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="d-input text-xs">
        <option value="">--</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

const asOptions = (items: readonly string[]) => items.map((v) => ({ value: v, label: v }))

interface ColumnChecksProps {
  readonly label: string
  readonly columns: readonly string[]
  readonly selected: readonly string[]
  readonly onChange: (next: string[]) => void
}

function ColumnChecks({ label, columns, selected, onChange }: ColumnChecksProps) {
  const { t } = useTranslation()
  return (
    <fieldset className="m-0 grid gap-1 border-0 p-0">
      <legend className="mb-1 p-0 font-semibold">{label}</legend>
      {columns.length === 0 ? (
        <p className="d-muted m-0 text-[11px]">{t('pipelines.cfg.noColumns')}</p>
      ) : (
        columns.map((c) => (
          <label key={c} className="flex items-center gap-2 text-[11px]">
            <input
              type="checkbox"
              checked={selected.includes(c)}
              onChange={(e) =>
                onChange(e.target.checked ? [...selected, c] : selected.filter((x) => x !== c))
              }
            />
            {c}
          </label>
        ))
      )}
    </fieldset>
  )
}

export default function NodeConfigForm({
  workspaceId,
  node,
  nodes,
  edges,
  onChange,
}: NodeConfigFormProps) {
  const { t } = useTranslation()
  const tablesQuery = useQuery({
    queryKey: keys.warehouseTables(workspaceId),
    queryFn: () => listWarehouseTables(workspaceId),
  })
  const sourcesQuery = useQuery({
    queryKey: keys.sources(workspaceId),
    queryFn: () => listCatalogSources(workspaceId, 100, 0),
    enabled: node.type.startsWith('source.'),
  })
  const tables = tablesQuery.data ?? []
  const cfg = parseConfig(node.config_json)
  const patch = (p: Record<string, unknown>) => onChange(withConfig(cfg, p))
  const upCols = upstreamColumns(node.id, nodes, edges, tables)

  if (node.type.startsWith('source.')) {
    const sources = (sourcesQuery.data ?? []).map((s) => ({ value: s.id, label: s.name }))
    return (
      <Pick
        label={t('pipelines.cfg.source')}
        value={str(cfg, 'source_id')}
        options={sources}
        onChange={(v) => patch({ source_id: v })}
      />
    )
  }

  if (node.type === 'transform.join') {
    const right = tables.find((x) => x.table_name === str(cfg, 'with_table'))
    return (
      <>
        <Pick
          label={t('pipelines.cfg.withTable')}
          value={str(cfg, 'with_table')}
          options={tables.map((x) => ({
            value: x.table_name,
            label: `${x.display_name || x.table_name} · ${x.layer}`,
          }))}
          onChange={(v) => patch({ with_table: v, right_key: '' })}
        />
        <Pick
          label={t('pipelines.cfg.leftKey')}
          value={str(cfg, 'left_key')}
          options={asOptions(upCols)}
          onChange={(v) => patch({ left_key: v })}
        />
        <Pick
          label={t('pipelines.cfg.rightKey')}
          value={str(cfg, 'right_key')}
          options={asOptions(tableColumns(right))}
          onChange={(v) => patch({ right_key: v })}
        />
        <Pick
          label={t('pipelines.cfg.joinType')}
          value={str(cfg, 'join_type') || 'inner'}
          options={[
            { value: 'inner', label: t('pipelines.cfg.joinInner') },
            { value: 'left', label: t('pipelines.cfg.joinLeft') },
          ]}
          onChange={(v) => patch({ join_type: v })}
        />
      </>
    )
  }

  if (node.type === 'transform.aggregate') {
    const list = measures(cfg)
    const setMeasure = (i: number, m: Partial<Measure>) =>
      patch({ measures: list.map((x, j) => (j === i ? { ...x, ...m } : x)) })
    return (
      <>
        <ColumnChecks
          label={t('pipelines.cfg.groupBy')}
          columns={upCols}
          selected={strList(cfg, 'group_by')}
          onChange={(next) => patch({ group_by: next })}
        />
        <div className="grid gap-1.5">
          <p className="m-0 font-semibold">{t('pipelines.cfg.measures')}</p>
          {list.map((m, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr] gap-1">
              <select
                aria-label={t('pipelines.cfg.fn')}
                value={m.fn}
                onChange={(e) => setMeasure(i, { fn: e.target.value as AggFn })}
                className="d-input text-xs"
              >
                {AGG_FNS.map((f) => (
                  <option key={f} value={f}>
                    {t(`pipelines.cfg.fns.${f}`)}
                  </option>
                ))}
              </select>
              <select
                aria-label={t('pipelines.cfg.column')}
                value={m.column}
                onChange={(e) => setMeasure(i, { column: e.target.value })}
                className="d-input text-xs"
              >
                <option value="">--</option>
                {upCols.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                aria-label={t('pipelines.cfg.resultName')}
                placeholder={t('pipelines.cfg.resultName')}
                value={m.as}
                onChange={(e) => setMeasure(i, { as: e.target.value })}
                className="d-input col-span-2 text-xs"
              />
            </div>
          ))}
          <button
            type="button"
            className="d-btn d-btn-quiet text-xs"
            onClick={() => patch({ measures: [...list, { column: '', fn: 'sum', as: '' }] })}
          >
            {t('pipelines.cfg.addMeasure')}
          </button>
        </div>
      </>
    )
  }

  if (node.type in MODEL_TYPE_REVERSE) {
    const kind = MODEL_TYPE_REVERSE[node.type]
    return (
      <>
        <label className="grid gap-1 font-semibold">
          {t('pipelines.cfg.outputName')}
          <input
            value={str(cfg, 'name')}
            onChange={(e) => patch({ name: e.target.value })}
            className="d-input text-xs"
          />
        </label>
        <p className="d-muted m-0 text-[11px]">{t(`pipelines.cfg.kinds.${kind}`)}</p>
        {kind !== 'mart' ? (
          <ColumnChecks
            label={t('pipelines.cfg.keys')}
            columns={upCols}
            selected={strList(cfg, 'keys')}
            onChange={(next) => patch({ keys: next })}
          />
        ) : null}
        {kind === 'fact' ? (
          <Pick
            label={t('pipelines.cfg.grain')}
            value={str(cfg, 'grain')}
            options={asOptions(upCols)}
            onChange={(v) => patch({ grain: v })}
          />
        ) : null}
      </>
    )
  }

  return (
    <label className="grid gap-1 font-semibold">
      JSON config
      <textarea
        rows={5}
        value={node.config_json}
        onChange={(e) => onChange(e.target.value)}
        className="d-input font-mono text-[11px]"
      />
    </label>
  )
}

const MODEL_TYPE_REVERSE: Record<string, (typeof MODEL_KINDS)[number]> = Object.fromEntries(
  MODEL_KINDS.map((k) => [MODEL_TYPE[k], k]),
)
