import { useQuery } from '@tanstack/react-query'
import { animate, stagger, svg } from 'animejs'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import barChart from 'react-useanimations/lib/barChart'
import database from 'react-useanimations/lib/database'
import pieChart from 'react-useanimations/lib/pieChart'
import uploadCloud from 'react-useanimations/lib/uploadCloud'
import { Icon } from '../../../components/ui/icon.tsx'
import { Panel } from '../../../components/ui/panel.tsx'
import { keys } from '../../../lib/query/keys.ts'
import { listDashboards } from '../../dashboards/services/dashboards.service.ts'
import { listDatasets } from '../../datasets/services/datasets.service.ts'
import { listMetrics } from '../../metrics/services/metrics.service.ts'

const LINE_X = [100, 300, 500, 700] as const

/** Source → datasets → metrics → dashboards, drawn with anime.js and sized by the workspace's real counts. */
export function PipelineVisual({ workspaceId }: { workspaceId: string }) {
  const { t } = useTranslation()
  const root = useRef<HTMLDivElement>(null)
  const datasets = useQuery({
    queryKey: keys.datasets(workspaceId),
    queryFn: () => listDatasets(workspaceId),
  })
  const metrics = useQuery({
    queryKey: keys.metrics(workspaceId),
    queryFn: () => listMetrics(workspaceId),
  })
  const dashboards = useQuery({
    queryKey: keys.dashboards(workspaceId),
    queryFn: () => listDashboards(workspaceId),
  })

  useEffect(() => {
    const el = root.current
    if (el === null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lines = animate(svg.createDrawable(el.querySelectorAll('.pv-line')), {
      draw: ['0 0', '0 1'],
      duration: 900,
      delay: stagger(350),
      ease: 'inOutQuad',
    })
    const nodes = animate(el.querySelectorAll('.pv-node'), {
      opacity: [0, 1],
      scale: [0.55, 1],
      duration: 650,
      delay: stagger(350),
      ease: 'outBack',
    })
    const pulse = animate(el.querySelectorAll('.pv-dot'), {
      opacity: [0, 1, 0],
      translateX: [0, 200],
      duration: 1800,
      delay: stagger(450, { start: 1800 }),
      loop: true,
      ease: 'linear',
    })
    return () => {
      lines.revert()
      nodes.revert()
      pulse.revert()
    }
  }, [])

  const stages = [
    { label: t('pipeline.source'), icon: uploadCloud, count: null },
    { label: t('pipeline.dataset'), icon: database, count: datasets.data?.length },
    { label: t('pipeline.metric'), icon: barChart, count: metrics.data?.length },
    { label: t('pipeline.dashboard'), icon: pieChart, count: dashboards.data?.length },
  ]

  return (
    <Panel title={t('pipeline.title')}>
      <p className="d-muted mt-0 mb-4 text-xs">{t('pipeline.caption')}</p>
      <div ref={root} className="relative">
        <svg
          viewBox="0 0 800 20"
          className="absolute inset-x-0 top-[34px] h-5 w-full"
          preserveAspectRatio="none"
          aria-hidden
        >
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <line
                className="pv-line"
                x1={LINE_X[i]}
                x2={LINE_X[i + 1]}
                y1="10"
                y2="10"
                stroke="var(--d-accent)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
              />
              <circle
                className="pv-dot"
                cx={LINE_X[i]}
                cy="10"
                r="4"
                fill="var(--d-accent-hi)"
                opacity="0"
              />
            </g>
          ))}
        </svg>
        <ol className="relative m-0 grid list-none grid-cols-4 p-0">
          {stages.map((s) => (
            <li key={s.label} className="flex flex-col items-center gap-1 text-center">
              <span className="pv-node d-card grid size-[72px] place-items-center rounded-full">
                <Icon animation={s.icon} size={34} className="d-accent" />
              </span>
              <span className="text-[11px] font-semibold sm:text-xs">{s.label}</span>
              {s.count === null ? null : (
                <span className="d-accent text-lg font-light">{s.count ?? '–'}</span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </Panel>
  )
}
