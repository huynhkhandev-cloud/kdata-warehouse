import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/providers/theme-provider.tsx'
import { EChart, type ChartOption } from '../../../components/ui/echart.tsx'
import { ChartCard } from './chart-card.tsx'
import { ChartEmpty } from './chart-empty.tsx'
import { animationOn, FONT, paletteFor, tooltipBase } from './palette.ts'
import { useWarehouseGraph } from './use-warehouse-graph.ts'

const ROW_HEIGHT = 46
const MIN_HEIGHT = 240

/** Sankey of how data flows: dataset to metric to dashboard, drawn from real references. */
export function LineageChart({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const g = useWarehouseGraph(workspaceId)

  const src = g

  const { option, height } = useMemo(() => {
    const p = paletteFor(theme)
    const names = new Map<string, string>()
    const nodes: { name: string; depth: number; itemStyle: { color: string } }[] = []
    const add = (id: string, label: string, depth: number) => {
      names.set(id, label)
      nodes.push({ name: id, depth, itemStyle: { color: p.series[depth] ?? p.series[0] } })
    }
    src.datasets.forEach((d) => add(d.id, d.name, 0))
    src.metrics.forEach((m) => add(m.id, m.name, 1))
    src.dashboards.forEach((d) => add(d.id, d.name, 2))
    const known = new Set(names.keys())
    const links = [
      ...src.metrics
        .filter((m) => known.has(m.dataset_id))
        .map((m) => ({ source: m.dataset_id, target: m.id, value: 1 })),
      ...src.views.flatMap((v) =>
        v.values
          .filter((x) => known.has(x.metric_id))
          .map((x) => ({ source: x.metric_id, target: v.id, value: 1 })),
      ),
    ]
    const widest = Math.max(src.datasets.length, src.metrics.length, src.dashboards.length)
    const opt: ChartOption = {
      animation: animationOn(),
      animationDuration: 1100,
      animationEasing: 'cubicOut',
      tooltip: {
        ...tooltipBase(p),
        trigger: 'item',
        formatter: (x: {
          dataType: string
          name: string
          data: { source?: string; target?: string }
        }) =>
          x.dataType === 'edge'
            ? `${names.get(x.data.source ?? '') ?? ''} → ${names.get(x.data.target ?? '') ?? ''}`
            : (names.get(x.name) ?? x.name),
      },
      series: [
        {
          type: 'sankey',
          left: 8,
          right: 150,
          top: 10,
          bottom: 10,
          nodeWidth: 12,
          nodeGap: 16,
          nodeAlign: 'justify',
          layoutIterations: 0,
          emphasis: { focus: 'adjacency' },
          lineStyle: { color: 'gradient', curveness: 0.55, opacity: 0.32 },
          itemStyle: { borderWidth: 0, borderRadius: 4 },
          label: {
            color: p.ink,
            fontFamily: FONT,
            fontSize: 12,
            fontWeight: 600,
            formatter: (x: { name: string }) => names.get(x.name) ?? x.name,
          },
          data: nodes,
          links,
        },
      ],
    }
    return {
      option: links.length === 0 ? null : opt,
      height: Math.max(MIN_HEIGHT, widest * ROW_HEIGHT + 40),
    }
  }, [src, theme])

  return (
    <ChartCard
      id="lin-title"
      title={t('shell.charts.lineage')}
      hint={t('shell.charts.lineageHint')}
    >
      <div className="lineage-cols" aria-hidden>
        <span>{t('workspaces.tabs.datasets')}</span>
        <span>{t('workspaces.tabs.metrics')}</span>
        <span>{t('workspaces.tabs.dashboards')}</span>
      </div>
      {option === null ? (
        <ChartEmpty
          kind="lineage"
          title={t('shell.charts.states.lineage.title')}
          detail={t('shell.charts.states.lineage.detail')}
          cta={
            g.pending
              ? undefined
              : g.datasets.length === 0
                ? { to: '/app/sources', label: t('shell.step1') }
                : { to: '/app/metrics', label: t('shell.step2') }
          }
        />
      ) : (
        <EChart option={option} height={height} label={t('shell.charts.lineage')} />
      )}
    </ChartCard>
  )
}
