import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import type UseAnimations from 'react-useanimations'
import { Icon } from '../../../components/ui/icon.tsx'

interface PanelEmptyProps {
  readonly animation: ComponentProps<typeof UseAnimations>['animation']
  readonly title: string
  readonly detail: string
  readonly cta?: { readonly to: string; readonly label: string }
}

/** Compact empty state for the overview panels: icon tile, one line of why, one next step. */
export function PanelEmpty({ animation, title, detail, cta }: PanelEmptyProps) {
  return (
    <div className="pe">
      <span className="pe-tile" aria-hidden>
        <Icon animation={animation} size={22} />
      </span>
      <div className="pe-copy">
        <p className="pe-title">{title}</p>
        <p className="pe-detail">{detail}</p>
      </div>
      {cta === undefined ? null : (
        <Link to={cta.to} className="pe-cta">
          {cta.label}
          <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  )
}
