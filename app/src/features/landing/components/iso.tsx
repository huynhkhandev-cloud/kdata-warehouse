import type { ReactNode } from 'react'

/** Shared isometric kit. Origin is (0,0); scenes place themselves with a translate. */
export const S = 40
export const COS = Math.cos(Math.PI / 6)
export const UNIT_X = COS * S

export type Pt = readonly [number, number, number]

/** x runs right-down, y runs left-down, z runs up. */
export function xy(x: number, y: number, z: number): [number, number] {
  return [(x - y) * UNIT_X, (x + y) * 0.5 * S - z * S]
}

export function poly(points: readonly Pt[]): string {
  return points
    .map(([x, y, z]) =>
      xy(x, y, z)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ')
}

export interface BoxProps {
  x: number
  y: number
  z?: number
  w: number
  d: number
  h: number
  top: string
  left: string
  right: string
  classes?: readonly [string, string, string]
  children?: ReactNode
}

/** A box with a lit top, a left face (y max) and a right face (x max). */
export function Box({ x, y, z = 0, w, d, h, top, left, right, classes, children }: BoxProps) {
  const x1 = x + w
  const y1 = y + d
  const z1 = z + h
  return (
    <g>
      <polygon
        className={classes?.[1]}
        points={poly([
          [x, y1, z],
          [x1, y1, z],
          [x1, y1, z1],
          [x, y1, z1],
        ])}
        fill={left}
      />
      <polygon
        className={classes?.[2]}
        points={poly([
          [x1, y, z],
          [x1, y1, z],
          [x1, y1, z1],
          [x1, y, z1],
        ])}
        fill={right}
      />
      <polygon
        className={classes?.[0]}
        points={poly([
          [x, y, z1],
          [x1, y, z1],
          [x1, y1, z1],
          [x, y1, z1],
        ])}
        fill={top}
      />
      {children}
    </g>
  )
}

interface FaceProps {
  x: number
  y: number
  z: number
  children: ReactNode
}

/** A drawing surface on a left face; (x, y, z) is its top-left corner, reading towards +x. */
export function LeftFace({ x, y, z, children }: FaceProps) {
  const [px, py] = xy(x, y, z)
  return <g transform={`translate(${px} ${py}) skewY(30)`}>{children}</g>
}

/** A drawing surface on a right face; (x, y, z) is its top-left (front) corner, reading towards -y. */
export function RightFace({ x, y, z, children }: FaceProps) {
  const [px, py] = xy(x, y, z)
  return <g transform={`translate(${px} ${py}) skewY(-30)`}>{children}</g>
}

export function Cloud({
  x,
  y,
  scale,
  delay,
}: {
  x: number
  y: number
  scale: number
  delay: number
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="kw-cloud" style={{ animationDelay: `-${delay}s` }} fill="#fff" opacity="0.75">
        <ellipse cx="0" cy="0" rx="46" ry="14" />
        <ellipse cx="-16" cy="-12" rx="22" ry="14" />
        <ellipse cx="14" cy="-16" rx="26" ry="17" />
      </g>
    </g>
  )
}

export function Planter({ x, y }: { x: number; y: number }) {
  const [cx, cy] = xy(x + 0.5, y + 0.5, 0.45)
  return (
    <g>
      <Box x={x} y={y} w={1} d={1} h={0.45} top="#f3efe8" left="#e2dbd0" right="#d3cabd" />
      <rect x={cx - 2} y={cy - 12} width="4" height="22" rx="2" fill="#7a5a3a" />
      <circle cx={cx} cy={cy - 32} r="24" fill="#6f8f6a" />
      <circle cx={cx - 13} cy={cy - 18} r="15" fill="#80a07a" />
      <circle cx={cx + 14} cy={cy - 20} r="14" fill="#5f7f5b" />
    </g>
  )
}

export function Ground({ x, y, w, d }: { x: number; y: number; w: number; d: number }) {
  return (
    <g filter="url(#kw-soft)">
      <Box x={x} y={y} w={w} d={d} h={0.35} top="#fbf8f3" left="#e9e2d6" right="#ddd5c7" />
    </g>
  )
}

/** Filters and gradients every scene shares; render once per svg. */
export function IsoDefs() {
  return (
    <defs>
      <filter id="kw-soft" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#1e2952" floodOpacity="0.22" />
      </filter>
    </defs>
  )
}

export const PACKET_TONES = [
  ['#e2a872', '#bd7f45', '#a06a36'],
  ['#eef1f7', '#b9c1cf', '#a0a9ba'],
  ['#ffd45e', '#e0a52b', '#c98a12'],
] as const
