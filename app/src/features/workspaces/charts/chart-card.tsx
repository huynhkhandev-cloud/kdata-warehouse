import type { ReactNode } from 'react'

interface ChartCardProps {
  readonly id: string
  readonly title: string
  readonly hint: string
  readonly tools?: ReactNode
  readonly children: ReactNode
}

/** Titled frame shared by the overview charts. */
export function ChartCard({ id, title, hint, tools, children }: ChartCardProps) {
  return (
    <section className="chart-card" aria-labelledby={id}>
      <header className="chart-head">
        <div>
          <h2 id={id}>{title}</h2>
          <p>{hint}</p>
        </div>
        {tools}
      </header>
      {children}
    </section>
  )
}
