import type { ReactNode } from 'react'
import { Reveal } from './reveal.tsx'

export function Panel({
  title,
  action,
  children,
}: {
  title?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Reveal>
      <section className="d-card p-6">
        {title === undefined ? null : (
          <header className="mb-4 flex items-center justify-between gap-3">
            <h2 className="m-0 text-base font-semibold">{title}</h2>
            {action}
          </header>
        )}
        {children}
      </section>
    </Reveal>
  )
}
