import { useQueries, useQuery } from '@tanstack/react-query'
import { LoadingLine } from '../../../components/ui/feedback.tsx'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { keys } from '../../../lib/query/keys.ts'
import trendingUp from 'react-useanimations/lib/trendingUp'
import { ChartCard } from '../charts/chart-card.tsx'
import { PanelEmpty } from './panel-empty.tsx'
import { listMetrics, metricValue } from '../../metrics/services/metrics.service.ts'

/** Each metric as one ruled row: name, calculation and its current value. */
export function FiguresTable({ workspaceId }: { workspaceId: string }) {
  const { t, i18n } = useTranslation()
  const list = useQuery({
    queryKey: keys.metrics(workspaceId),
    queryFn: () => listMetrics(workspaceId),
  })
  const metrics = list.data ?? []
  const values = useQueries({
    queries: metrics.map((m) => ({
      queryKey: keys.metricValue(workspaceId, m.id),
      queryFn: () => metricValue(workspaceId, m.id),
    })),
  })
  const format = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 })
  return (
    <ChartCard
      id="fig-title"
      title={t('shell.figures')}
      hint={t('shell.panel.figuresHint')}
      tools={
        <Link to="/app/metrics" className="panel-link">
          {t('shell.seeAll')}
        </Link>
      }
    >
      {list.isPending ? (
        <LoadingLine />
      ) : metrics.length === 0 ? (
        <PanelEmpty
          animation={trendingUp}
          title={t('shell.panel.figuresEmpty.title')}
          detail={t('shell.panel.figuresEmpty.detail')}
          cta={{ to: '/app/metrics', label: t('shell.step2') }}
        />
      ) : (
        <ul className="fig-list">
          {metrics.slice(0, 6).map((m, i) => {
            const raw = values[i]?.data
            const n = Number(raw)
            return (
              <li key={m.id}>
                <span className="min-w-0">
                  <span className="fig-name">{m.name}</span>
                  <span className="fig-agg">
                    {t(`metrics.agg.${m.aggregation}`, m.aggregation)}
                  </span>
                </span>
                <span className="fig-val">
                  {raw === undefined ? '…' : Number.isNaN(n) ? raw : format.format(n)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </ChartCard>
  )
}
