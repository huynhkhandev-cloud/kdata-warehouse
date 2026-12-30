import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/providers/theme-provider.tsx'
import { EChart, type ChartOption } from '../../../components/ui/echart.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { metricBreakdown } from '../../metrics/services/metrics.service.ts'
import { ChartCard } from './chart-card.tsx'
import { ChartEmpty } from './chart-empty.tsx'
import { animationOn, FONT, paletteFor, tooltipBase } from './palette.ts'
import { useWarehouseGraph } from './use-warehouse-graph.ts'

const HEIGHT = 300

/** Nightingale rose of one metric cut by one text column; pick both with the controls. */
export function BreakdownChart({ workspaceId }: { workspaceId: string }) {
  const { t, i18n } = useTranslation()
  const { theme } = useTheme()
  const g = useWarehouseGraph(workspaceId)
  const [metricPick, setMetricPick] = useState('')
  const [columnPick, setColumnPick] = useState('')

  const metric = g.metrics.find((m) => m.id === metricPick) ?? g.metrics[0]
  const columns = useMemo(
    () =>
      (g.details.find((d) => d.id === metric?.dataset_id)?.columns ?? []).filter(
        (c) => c.type_name === 'text' && !c.sensitive,
      ),
    [g.details, metric?.dataset_id],
  )
  const column = columns.find((c) => c.name === columnPick) ?? columns[0]

  const groups = useQuery({
    queryKey: keys.breakdown(workspaceId, metric?.id ?? '', column?.name ?? ''),
    queryFn: () => metricBreakdown(workspaceId, metric?.id ?? '', column?.name ?? ''),
    enabled: metric !== undefined && column !== undefined,
  })

  const source = groups.data

  const option = useMemo<ChartOption | null>(() => {
    const rows = (source ?? []).map((r) => ({ name: r.group, value: Number(r.value) }))
    if (rows.length === 0) return null
    const p = paletteFor(theme)
    const fmt = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 })
    return {
      animation: animationOn(),
      animationDuration: 900,
      animationEasing: 'cubicOut',
      color: [...p.series],
      tooltip: {
        ...tooltipBase(p),
        trigger: 'item',
        formatter: (x: { name: string; value: number; percent: number }) =>
          `<b>${x.name}</b><br/>${fmt.format(x.value)} · ${x.percent}%`,
      },
      series: [
        {
          type: 'pie',
          roseType: 'area',
          radius: ['14%', '58%'],
          center: ['50%', '52%'],
          itemStyle: { borderRadius: 10, borderColor: p.panel, borderWidth: 3 },
          label: {
            color: p.ink,
            fontFamily: FONT,
            fontSize: 12,
            formatter: '{b}',
            overflow: 'none',
          },
          labelLine: { lineStyle: { color: p.line }, length: 10, length2: 8 },
          emphasis: {
            scaleSize: 8,
            itemStyle: { shadowBlur: 24, shadowColor: 'rgb(10 106 212 / .35)' },
          },
          animationType: 'expansion',
          data: rows,
        },
      ],
    }
  }, [source, theme, i18n.language])

  const tools =
    g.metrics.length === 0 ? null : (
      <div className="chart-tools">
        <label>
          <span className="sr-only">{t('shell.charts.metric')}</span>
          <select
            value={metric?.id ?? ''}
            onChange={(e) => {
              setMetricPick(e.target.value)
              setColumnPick('')
            }}
          >
            {g.metrics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <span aria-hidden>{t('shell.charts.by')}</span>
        <label>
          <span className="sr-only">{t('shell.charts.dimension')}</span>
          <select
            value={column?.name ?? ''}
            onChange={(e) => setColumnPick(e.target.value)}
            disabled={columns.length === 0}
          >
            {columns.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
    )

  return (
    <ChartCard
      id="brk-title"
      title={t('shell.charts.breakdown')}
      hint={t('shell.charts.breakdownHint')}
      tools={tools}
    >
      {option === null ? (
        <ChartEmpty
          kind="breakdown"
          title={t('shell.charts.states.breakdown.title')}
          detail={
            metric !== undefined && columns.length === 0
              ? t('shell.charts.noDim')
              : t('shell.charts.states.breakdown.detail')
          }
          cta={
            g.pending || groups.isFetching || metric !== undefined
              ? undefined
              : { to: '/app/metrics', label: t('shell.step2') }
          }
        />
      ) : (
        <EChart option={option} height={HEIGHT} label={t('shell.charts.breakdown')} />
      )}
    </ChartCard>
  )
}
