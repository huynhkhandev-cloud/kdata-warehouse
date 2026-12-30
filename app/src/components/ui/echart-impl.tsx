import { BarChart, PieChart, SankeyChart, SunburstChart } from 'echarts/charts'
import { TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { useEffect, useRef } from 'react'

echarts.use([BarChart, PieChart, SankeyChart, SunburstChart, TooltipComponent, CanvasRenderer])

export type ChartOption = echarts.EChartsCoreOption

export interface EChartProps {
  readonly option: ChartOption
  readonly height: number
  readonly label: string
}

/** One ECharts canvas that resizes with its box and re-plays the draw animation on new options. */
export default function EChartImpl({ option, height, label }: EChartProps) {
  const host = useRef<HTMLDivElement>(null)
  const chart = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const el = host.current
    if (el === null) return
    const instance = echarts.init(el, undefined, { renderer: 'canvas' })
    chart.current = instance
    const observer = new ResizeObserver(() => instance.resize())
    observer.observe(el)
    return () => {
      observer.disconnect()
      instance.dispose()
      chart.current = null
    }
  }, [])

  useEffect(() => {
    chart.current?.setOption(option, true)
  }, [option])

  return <div ref={host} role="img" aria-label={label} style={{ height }} />
}
