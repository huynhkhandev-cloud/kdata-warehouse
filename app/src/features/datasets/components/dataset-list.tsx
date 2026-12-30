import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState, ErrorBanner, LoadingLine } from '../../../components/ui/feedback.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { listDatasets, listWarehouseTables } from '../services/datasets.service.ts'
import { Link } from 'react-router'
import { DatasetDetailPanel } from './dataset-detail-panel.tsx'

export function DatasetList({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const [openId, setOpenId] = useState<string | null>(null)
  const q = useQuery({
    queryKey: keys.datasets(workspaceId),
    queryFn: () => listDatasets(workspaceId),
  })

  const wt = useQuery({
    queryKey: keys.warehouseTables(workspaceId),
    queryFn: () => listWarehouseTables(workspaceId),
  })
  const layers = ['bronze', 'silver', 'gold'] as const

  return (
    <div className="grid gap-6">
      {(wt.data ?? []).length > 0 ? (
        <Panel title={t('datasets.warehouse.title')}>
          <div className="grid gap-4 sm:grid-cols-3">
            {layers.map((layer) => (
              <section key={layer} aria-label={t(`datasets.warehouse.${layer}`)}>
                <h3 className="m-0 mb-2 text-xs font-bold uppercase">
                  {t(`datasets.warehouse.${layer}`)}
                </h3>
                <ul className="m-0 grid list-none gap-1.5 p-0">
                  {(wt.data ?? [])
                    .filter((x) => x.layer === layer)
                    .map((x) => (
                      <li key={x.table_name} className="d-row px-3 py-2 text-xs">
                        <span className="font-semibold">{x.display_name || x.table_name}</span>
                        <span className="d-muted ml-2">
                          {x.kind} · {x.row_count}
                        </span>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        </Panel>
      ) : null}
      <Panel title={t('workspaces.tabs.datasets')}>
        {q.isPending ? <LoadingLine /> : null}
        <ErrorBanner error={q.error} />
        {q.data?.length === 0 ? (
          <>
            <EmptyState title={t('datasets.emptyTitle')} detail={t('datasets.emptyDetail')} />
            <Link to="/app/sources" className="panel-link mt-3 inline-block">
              {t('datasets.connectCta')}
            </Link>
          </>
        ) : null}
        <ul className="m-0 grid list-none gap-2 p-0">
          {(q.data ?? []).map((d, i) => (
            <motion.li
              key={d.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <button
                type="button"
                aria-expanded={openId === d.id}
                onClick={() => setOpenId(openId === d.id ? null : d.id)}
                className="d-row flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left font-[inherit] text-[inherit]"
              >
                <span className="text-sm font-semibold">{d.name}</span>
                <span className="d-muted text-xs">{d.description}</span>
              </button>
            </motion.li>
          ))}
        </ul>
      </Panel>
      {openId === null ? null : (
        <DatasetDetailPanel
          workspaceId={workspaceId}
          datasetId={openId}
          onDeleted={() => setOpenId(null)}
        />
      )}
    </div>
  )
}
