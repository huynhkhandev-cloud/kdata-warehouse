import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { listWarehouseTables } from '../../datasets/services/datasets.service.ts'
import { listCatalogSources } from '../../sources/services/sources.service.ts'
import { keys } from '../../../lib/query/keys.ts'
import {
  AGG_FNS,
  measures,
  parseConfig,
  str,
  strList,
  tableColumns,
  withConfig,
  type Measure,
} from '../lib/node-config.ts'
import { inputColumns, isSourceType, safeName, sourceChoice, sourceTable } from '../lib/steps.ts'
import type { GraphEdge, GraphNode, NodeTypeSpec } from '../types/pipeline.types.ts'
import { Picker, type PickerOption } from './picker.tsx'

interface NodeConfigFormProps {
  readonly workspaceId: string
  readonly node: GraphNode
  readonly nodes: readonly GraphNode[]
  readonly edges: readonly GraphEdge[]
  readonly nodeTypes: readonly NodeTypeSpec[]
  /** `type` is set when the chosen table also decides the kind of source step. */
  readonly onChange: (configJson: string, type?: string) => void
}

const FILTER_OPS = ['eq', 'ne', 'gt', 'lt', 'not_null'] as const
const CAST_TYPES = ['text', 'integer', 'bigint', 'decimal', 'boolean', 'timestamp'] as const

const asOptions = (items: readonly string[]): PickerOption[] =>
  items.map((v) => ({ value: v, label: v }))

interface ColumnChipsProps {
  readonly label: string
  readonly columns: readonly string[]
  readonly selected: readonly string[]
  readonly onChange: (next: string[]) => void
}

function ColumnChips({ label, columns, selected, onChange }: ColumnChipsProps) {
  const { t } = useTranslation()
  return (
    <fieldset className="pl-field">
      <legend>{label}</legend>
      {columns.length === 0 ? (
        <p className="pl-hint">{t('pipelines.cfg.noColumns')}</p>
      ) : (
        <div className="pl-chips">
          {columns.map((c) => (
            <button
              key={c}
              type="button"
              className="pl-chip"
              aria-pressed={selected.includes(c)}
              onClick={() =>
                onChange(selected.includes(c) ? selected.filter((x) => x !== c) : [...selected, c])
              }
            >
              {c}
            </button>
          ))}
        </div>
      )}
    </fieldset>
  )
}

export default function NodeConfigForm({
  workspaceId,
  node,
  nodes,
  edges,
  nodeTypes,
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
    enabled: isSourceType(node.type),
  })
  const tables = tablesQuery.data ?? []
  const sources = sourcesQuery.data ?? []
  const cfg = parseConfig(node.config_json)
  const patch = (p: Record<string, unknown>) => onChange(withConfig(cfg, p))
  const columns = inputColumns(node.id, nodes, edges, tables)

  const pick = (label: string, key: string, options: readonly PickerOption[]) => (
    <Picker
      label={label}
      value={str(cfg, key)}
      options={options}
      placeholder={t('pipelines.cfg.choose')}
      emptyText={t('pipelines.cfg.noColumns')}
      onChange={(v) => patch({ [key]: v })}
    />
  )
  const text = (label: string, key: string, clean: (v: string) => string = (v) => v) => (
    <label className="pl-field">
      <span>{label}</span>
      <input
        className="pl-input"
        value={str(cfg, key)}
        onChange={(e) => patch({ [key]: clean(e.target.value) })}
      />
    </label>
  )

  if (isSourceType(node.type)) {
    const loaded = tables.filter((x) => x.layer === 'bronze' && x.origin_kind === 'source')
    const options = loaded.map((x) => ({
      value: x.table_name,
      label: x.display_name || x.table_name,
      hint: sources.find((s) => s.id === x.origin_id)?.name,
    }))
    return (
      <>
        <Picker
          label={t('pipelines.cfg.table')}
          value={str(cfg, 'source_id') ? (sourceTable(node, tables)?.table_name ?? '') : ''}
          options={options}
          placeholder={t('pipelines.cfg.choose')}
          emptyText={t('pipelines.cfg.noTables')}
          onChange={(name) => {
            const table = loaded.find((x) => x.table_name === name)
            if (!table) return
            const kind = sources.find((s) => s.id === table.origin_id)?.kind ?? 'postgres'
            const next = sourceChoice(table, kind, nodeTypes)
            onChange(next.configJson, next.type)
          }}
        />
        {tablesQuery.isSuccess && options.length === 0 ? (
          <p className="pl-hint">{t('pipelines.cfg.noTables')}</p>
        ) : null}
      </>
    )
  }

  switch (node.type) {
    case 'transform.filter':
      return (
        <>
          {pick(t('pipelines.cfg.column'), 'column', asOptions(columns))}
          {pick(
            t('pipelines.cfg.condition'),
            'op',
            FILTER_OPS.map((op) => ({ value: op, label: t(`pipelines.cfg.ops.${op}`) })),
          )}
          {str(cfg, 'op') !== 'not_null' ? text(t('pipelines.cfg.value'), 'value') : null}
        </>
      )
    case 'transform.dedupe':
      return (
        <ColumnChips
          label={t('pipelines.cfg.dedupeKeys')}
          columns={columns}
          selected={strList(cfg, 'keys')}
          onChange={(keys) => patch({ keys })}
        />
      )
    case 'transform.rename':
      return (
        <>
          {pick(t('pipelines.cfg.column'), 'from', asOptions(columns))}
          {text(t('pipelines.cfg.newName'), 'to', safeName)}
        </>
      )
    case 'transform.cast':
      return (
        <>
          {pick(t('pipelines.cfg.column'), 'column', asOptions(columns))}
          {pick(
            t('pipelines.cfg.toType'),
            'to_type',
            CAST_TYPES.map((ty) => ({ value: ty, label: t(`pipelines.cfg.types.${ty}`) })),
          )}
        </>
      )
    case 'quality.not_null':
      return pick(t('pipelines.cfg.column'), 'column', asOptions(columns))
    case 'transform.join': {
      const right = tables.find((x) => x.table_name === str(cfg, 'with_table'))
      return (
        <>
          <Picker
            label={t('pipelines.cfg.withTable')}
            value={str(cfg, 'with_table')}
            options={tables.map((x) => ({
              value: x.table_name,
              label: x.display_name || x.table_name,
              hint: t(`pipelines.cfg.stage.${x.layer}`),
            }))}
            placeholder={t('pipelines.cfg.choose')}
            emptyText={t('pipelines.cfg.noTables')}
            onChange={(v) => patch({ with_table: v, right_key: '' })}
          />
          {pick(t('pipelines.cfg.leftKey'), 'left_key', asOptions(columns))}
          {pick(t('pipelines.cfg.rightKey'), 'right_key', asOptions(tableColumns(right)))}
          <Picker
            label={t('pipelines.cfg.joinType')}
            value={str(cfg, 'join_type') || 'inner'}
            options={[
              { value: 'inner', label: t('pipelines.cfg.joinInner') },
              { value: 'left', label: t('pipelines.cfg.joinLeft') },
            ]}
            placeholder={t('pipelines.cfg.choose')}
            emptyText=""
            onChange={(v) => patch({ join_type: v })}
          />
        </>
      )
    }
    case 'transform.aggregate': {
      const list = measures(cfg)
      const setMeasure = (i: number, m: Partial<Measure>) =>
        patch({ measures: list.map((x, j) => (j === i ? { ...x, ...m } : x)) })
      return (
        <>
          <ColumnChips
            label={t('pipelines.cfg.groupBy')}
            columns={columns}
            selected={strList(cfg, 'group_by')}
            onChange={(group_by) => patch({ group_by })}
          />
          <div className="pl-field">
            <span>{t('pipelines.cfg.measures')}</span>
            {list.map((m, i) => (
              <div key={i} className="pl-measure">
                <Picker
                  label={t('pipelines.cfg.fn')}
                  value={m.fn}
                  options={AGG_FNS.map((f) => ({ value: f, label: t(`pipelines.cfg.fns.${f}`) }))}
                  placeholder={t('pipelines.cfg.choose')}
                  emptyText=""
                  onChange={(v) => setMeasure(i, { fn: v as Measure['fn'] })}
                />
                <Picker
                  label={t('pipelines.cfg.column')}
                  value={m.column}
                  options={asOptions(columns)}
                  placeholder={t('pipelines.cfg.choose')}
                  emptyText={t('pipelines.cfg.noColumns')}
                  onChange={(column) => setMeasure(i, { column })}
                />
                <button
                  type="button"
                  className="pl-link"
                  onClick={() => patch({ measures: list.filter((_, j) => j !== i) })}
                >
                  {t('pipelines.cfg.removeMeasure')}
                </button>
              </div>
            ))}
            <button
              type="button"
              className="pl-btn"
              onClick={() => patch({ measures: [...list, { column: '', fn: 'sum', as: '' }] })}
            >
              {t('pipelines.cfg.addMeasure')}
            </button>
          </div>
        </>
      )
    }
    case 'model.dim':
    case 'model.fact':
    case 'model.mart': {
      const kind = node.type.slice('model.'.length)
      return (
        <>
          <p className="pl-hint">{t(`pipelines.cfg.kinds.${kind}`)}</p>
          {text(t('pipelines.cfg.outputName'), 'name', safeName)}
          {kind !== 'mart' ? (
            <ColumnChips
              label={t('pipelines.cfg.keys')}
              columns={columns}
              selected={strList(cfg, 'keys')}
              onChange={(keys) => patch({ keys })}
            />
          ) : null}
          {kind === 'fact' ? pick(t('pipelines.cfg.grain'), 'grain', asOptions(columns)) : null}
        </>
      )
    }
    default:
      return <p className="pl-hint">{t('pipelines.cfg.noSettings')}</p>
  }
}
