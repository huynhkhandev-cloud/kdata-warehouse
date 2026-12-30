import { Link } from 'react-router'

export type EmptyKind = 'lineage' | 'breakdown' | 'schema'

interface ChartEmptyProps {
  readonly kind: EmptyKind
  readonly title: string
  readonly detail: string
  readonly cta?: { readonly to: string; readonly label: string }
}

/** Blueprint outlines of the chart that will appear; no invented data, only the shape of it. */
function Blueprint({ kind }: { kind: EmptyKind }) {
  if (kind === 'lineage') {
    return (
      <svg viewBox="0 0 320 132" aria-hidden className="ce-art">
        <g className="ce-line" fill="none">
          <rect x="6" y="10" width="56" height="30" rx="8" />
          <rect x="6" y="51" width="56" height="30" rx="8" />
          <rect x="6" y="92" width="56" height="30" rx="8" />
          <rect x="132" y="22" width="56" height="30" rx="8" />
          <rect x="132" y="80" width="56" height="30" rx="8" />
          <rect x="258" y="51" width="56" height="30" rx="8" />
          <path d="M62 25C97 25 97 37 132 37M62 66C97 66 97 37 132 37M62 107C97 107 97 95 132 95" />
          <path d="M188 37C223 37 223 66 258 66M188 95C223 95 223 66 258 66" />
        </g>
        <circle className="ce-dot ce-dot-a" r="3.5" />
        <circle className="ce-dot ce-dot-b" r="3.5" />
      </svg>
    )
  }
  if (kind === 'breakdown') {
    return (
      <svg viewBox="0 0 320 132" aria-hidden className="ce-art">
        <g className="ce-spin" style={{ transformOrigin: '160px 66px' }}>
          <circle className="ce-ring" cx="160" cy="66" r="48" strokeDasharray="38 14" />
          <circle className="ce-ring ce-ring-b" cx="160" cy="66" r="30" strokeDasharray="22 10" />
        </g>
        <circle className="ce-core" cx="160" cy="66" r="9" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 320 132" aria-hidden className="ce-art">
      <g className="ce-spin ce-spin-rev" style={{ transformOrigin: '160px 66px' }}>
        <circle className="ce-ring" cx="160" cy="66" r="58" strokeDasharray="6 8" />
        <circle className="ce-ring" cx="160" cy="66" r="40" strokeDasharray="30 9" />
      </g>
      <circle className="ce-ring ce-ring-b" cx="160" cy="66" r="22" strokeDasharray="14 7" />
      <circle className="ce-core" cx="160" cy="66" r="7" />
    </svg>
  )
}

/** Designed empty state shared by the overview charts. */
export function ChartEmpty({ kind, title, detail, cta }: ChartEmptyProps) {
  return (
    <div className={`ce ce-${kind}`}>
      <Blueprint kind={kind} />
      <p className="ce-title">{title}</p>
      <p className="ce-detail">{detail}</p>
      {cta === undefined ? null : (
        <Link to={cta.to} className="ce-cta">
          {cta.label}
          <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  )
}
