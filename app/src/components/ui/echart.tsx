import { lazy, Suspense } from 'react'
import type { EChartProps } from './echart-impl.tsx'
import { Skeleton } from './skeleton.tsx'

export type { ChartOption } from './echart-impl.tsx'

const Impl = lazy(() => import('./echart-impl.tsx'))

/** ECharts loaded on demand so the chart engine stays out of the first paint. */
export function EChart(props: EChartProps) {
  return (
    <Suspense fallback={<Skeleton width="100%" height={`${props.height}px`} />}>
      <Impl {...props} />
    </Suspense>
  )
}
