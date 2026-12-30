import { useQueries, useQuery } from '@tanstack/react-query'
import { LoadingLine } from '../../../components/ui/feedback.tsx'
import { Skeleton } from '../../../components/ui/skeleton.tsx'
import { useTranslation } from 'react-i18next'
import database from 'react-useanimations/lib/database'
import { Link, useSearchParams } from 'react-router'
import { ChartCard } from '../charts/chart-card.tsx'
import { PanelEmpty } from './panel-empty.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { getDataset, listDatasets, readRows } from '../../datasets/services/datasets.service.ts'

/** Overview table of datasets (filtered by the header search), linking into the datasets section. */
export function DatasetTable({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const needle = (params.get('q') ?? '').trim().toLowerCase()
  const q = useQuery({
    queryKey: keys.datasets(workspaceId),
    queryFn: () => listDatasets(workspaceId),
  })
  const rows = (q.data ?? [])
    .filter((d) => `${d.name} ${d.description}`.toLowerCase().includes(needle))
    .slice(0, 6)
  const details = useQueries({
    queries: rows.map((d) => ({
      queryKey: keys.dataset(workspaceId, d.id),
      queryFn: () => getDataset(workspaceId, d.id),
    })),
  })
  const counts = useQueries({
    queries: rows.map((d) => ({
      queryKey: keys.rows(workspaceId, d.id, 0),
      queryFn: () => readRows(workspaceId, d.id, 1, 0),
    })),
  })
  const searching = needle !== ''
  return (
    <ChartCard
      id="ds-title"
      title={t('shell.recent')}
      hint={t('shell.panel.datasetsHint')}
      tools={
        <Link to="/app/datasets" className="panel-link">
          {t('shell.seeAll')}
        </Link>
      }
    >
      {q.isPending ? (
        <LoadingLine />
      ) : rows.length === 0 ? (
        <PanelEmpty
          animation={database}
          title={t(searching ? 'shell.panel.noMatch' : 'shell.panel.datasetsEmpty.title')}
          detail={t(searching ? 'shell.panel.noMatchDetail' : 'shell.panel.datasetsEmpty.detail')}
          cta={searching ? undefined : { to: '/app/sources', label: t('shell.step1') }}
        />
      ) : (
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('shell.colName')}</th>
              <th className="num">{t('shell.colColumns')}</th>
              <th className="num">{t('shell.colRows')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d, i) => (
              <tr key={d.id}>
                <td>
                  <span className="font-semibold">{d.name}</span>{' '}
                  <span className="d-muted">{d.description}</span>
                </td>
                <td className="num">
                  {details[i]?.data?.columns.length ?? <Skeleton width="2ch" />}
                </td>
                <td className="num">{counts[i]?.data?.total ?? <Skeleton width="3ch" />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ChartCard>
  )
}
