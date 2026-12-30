import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/providers/theme-provider.tsx'
import { EChart, type ChartOption } from '../../../components/ui/echart.tsx'
import { ChartCard } from './chart-card.tsx'
import { ChartEmpty } from './chart-empty.tsx'
import { animationOn, FONT, paletteFor, tooltipBase } from './palette.ts'
import { useWarehouseGraph } from './use-warehouse-graph.ts'

const HEIGHT = 300

interface Slice {
  name: string
  value?: number
  itemStyle?: { color: string }
  children?: Slice[]
}

/** Sunburst of every dataset: its column types, then the columns; sensitive ones glow amber. */
export function SchemaChart({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const g = useWarehouseGraph(workspaceId)

  const details = g.details

  const option = useMemo<ChartOption | null>(() => {
    if (details.length === 0) return null
    const p = paletteFor(theme)
    const data: Slice[] = details.map((d, i) => {
      const color = p.series[i % p.series.length] ?? p.series[0]
      const byType = new Map<string, Slice[]>()
      d.columns.forEach((c) => {
        const leaf: Slice = {
          name: c.name,
          value: 1,
          ...(c.sensitive ? { itemStyle: { color: p.warn } } : {}),
        }
        byType.set(c.type_name, [...(byType.get(c.type_name) ?? []), leaf])
      })
      return {
        name: d.name,
        itemStyle: { color },
        children: [...byType.entries()].map(([type, children]) => ({ name: type, children })),
      }
    })
    return {
      animation: animationOn(),
      animationDuration: 1000,
      animationEasing: 'cubicOut',
      tooltip: { ...tooltipBase(p), trigger: 'item', formatter: '{b}' },
      series: [
        {
          type: 'sunburst',
          radius: ['14%', '92%'],
          center: ['50%', '50%'],
          sort: undefined,
          nodeClick: 'rootToNode',
          itemStyle: { borderColor: p.panel, borderWidth: 2, borderRadius: 6 },
          label: { color: '#fff', fontFamily: FONT, fontSize: 11, minAngle: 14 },
          levels: [
            {},
            { r0: '14%', r: '44%', label: { fontWeight: 700 } },
            { r0: '44%', r: '66%', itemStyle: { opacity: 0.78 }, label: { fontSize: 10 } },
            { r0: '68%', r: '72%', label: { show: false }, itemStyle: { opacity: 0.9 } },
          ],
          emphasis: { focus: 'ancestor' },
          data,
        },
      ],
    }
  }, [details, theme])

  return (
    <ChartCard id="sch-title" title={t('shell.charts.schema')} hint={t('shell.charts.schemaHint')}>
      {option === null ? (
        <ChartEmpty
          kind="schema"
          title={t('shell.charts.states.schema.title')}
          detail={t('shell.charts.states.schema.detail')}
          cta={g.pending ? undefined : { to: '/app/sources', label: t('shell.step1') }}
        />
      ) : (
        <EChart option={option} height={HEIGHT} label={t('shell.charts.schema')} />
      )}
    </ChartCard>
  )
}
