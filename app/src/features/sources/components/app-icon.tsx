import type { ReactNode } from 'react'

interface Look {
  readonly from: string
  readonly to: string
  readonly glyph: ReactNode
}

const bars = <path d="M7 17v-5M12 17V7M17 17v-8" />
const LOOKS: Readonly<Record<string, Look>> = {
  postgres: {
    from: '#5b8def',
    to: '#2c4fb8',
    glyph: (
      <>
        <ellipse cx="12" cy="7" rx="6" ry="2.6" />
        <path d="M6 7v10c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6V7M6 12c0 1.4 2.7 2.6 6 2.6s6-1.2 6-2.6" />
      </>
    ),
  },
  google_sheets: {
    from: '#4cd07d',
    to: '#17924a',
    glyph: (
      <>
        <rect x="5.5" y="5" width="13" height="14" rx="2" />
        <path d="M5.5 10h13M5.5 14.5h13M11 10v9" />
      </>
    ),
  },
  firebase: {
    from: '#ffc53d',
    to: '#f26b1d',
    glyph: (
      <path d="M12 4.5c3 3 5 5.6 5 9a5 5 0 0 1-10 0c0-1.8.8-3.2 2-4.6.3 1.300 1 2 1.8 2.3-.4-2.6.200-4.700 1.2-6.700Z" />
    ),
  },
  google_ads: { from: '#55c2ff', to: '#1673e6', glyph: bars },
  meta_ads: {
    from: '#7aa2ff',
    to: '#6b3fe0',
    glyph: (
      <path d="M12 12c-2-3.300-3.400-4.500-5-4.500-2 0-3 2.400-3 4.500s1 4.500 3 4.500c1.600 0 3-1.2 5-4.500s3.400-4.500 5-4.500c2 0 3 2.400 3 4.500s-1 4.500-3 4.500c-1.600 0-3-1.2-5-4.500Z" />
    ),
  },
  tiktok_ads: {
    from: '#3a3a42',
    to: '#0b0b0f',
    glyph: <path d="M13 5v10a3.500 3.500 0 1 1-3.500-3.500M13 5c.5 2.600 2.300 4.200 5 4.500" />,
  },
  csv: {
    from: '#a9b4c6',
    to: '#657086',
    glyph: <path d="M7 4.500h7l4 4V19.500H7ZM14 4.500v4h4M10 13h5M10 16h5" />,
  },
  http_json: {
    from: '#4fd6cf',
    to: '#108a96',
    glyph: <path d="M9 6c-4 0-1 5.500-4 6 3 .5 0 6 4 6M15 6c4 0 1 5.500 4 6-3 .5 0 6-4 6" />,
  },
}

const FALLBACK: Look = { from: '#a9b4c6', to: '#657086', glyph: bars }

/** Squircle app icon for a connector, drawn locally so no vendor artwork is shipped. */
export function AppIcon({ id }: { readonly id: string }) {
  const look = LOOKS[id] ?? FALLBACK
  return (
    <span
      className="ai"
      aria-hidden="true"
      style={{ backgroundImage: `linear-gradient(165deg, ${look.from}, ${look.to})` }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <g strokeLinecap="round" strokeLinejoin="round">
          {look.glyph}
        </g>
      </svg>
    </span>
  )
}
