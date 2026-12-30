interface Brand {
  hue: string
  paths: readonly string[]
  rect?: { x: number; y: number; w: number; h: number; rx: number }
}

/** Icon and gradient of each Kworks product, matching the Kworks site. */
const BRANDS: Record<string, Brand> = {
  Ktask: {
    hue: 'from-[#fb923c] to-[#d63a00]',
    rect: { x: 3, y: 3, w: 18, h: 18, rx: 2 },
    paths: ['M8 7v7', 'M12 7v4', 'M16 7v9'],
  },
  KConnect: {
    hue: 'from-[#fbbf24] to-[#b45309]',
    paths: [
      'M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
      'M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1',
    ],
  },
  KAuth: {
    hue: 'from-[#64748b] to-[#1e293b]',
    paths: [
      'M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4',
      'M14 13.12c0 2.38 0 6.38-1 8.88',
      'M17.29 21.02c.12-.6.43-2.3.5-3.02',
      'M2 12a10 10 0 0 1 18-6',
      'M2 16h.01',
      'M21.8 16c.2-2 .131-5.354 0-6',
      'M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2',
      'M8.65 22c.21-.66.45-1.32.57-2',
      'M9 6.8a6 6 0 0 1 9 5.2v2',
    ],
  },
  Kbog: {
    hue: 'from-[#f472b6] to-[#be185d]',
    paths: [
      'M13 21h8',
      'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
    ],
  },
  Kjobs: {
    hue: 'from-[#2dd4bf] to-[#0f766e]',
    paths: [
      'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
      'm16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z',
    ],
  },
  Jobs: {
    hue: 'from-[#60a5fa] to-[#1d4ed8]',
    rect: { x: 2, y: 6, w: 20, h: 14, rx: 2 },
    paths: [
      'M12 12h.01',
      'M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2',
      'M22 13a18.15 18.15 0 0 1-20 0',
    ],
  },
}

interface ProductMarkProps {
  name: string
  className?: string
}

/** Gradient tile with the product's own glyph, same as on kwork.io.vn. */
export function ProductMark({ name, className = 'size-9' }: ProductMarkProps) {
  const brand = BRANDS[name]
  if (!brand) return null
  const { rect } = brand
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-[28%] bg-gradient-to-b text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.45),0_6px_14px_-6px_rgb(0_0_0/0.45)] ${brand.hue} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-1/2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {rect ? <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} rx={rect.rx} /> : null}
        {brand.paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  )
}
