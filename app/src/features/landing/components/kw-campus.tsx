import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { DARK, ORANGE, WHITE } from './kw-buildings.tsx'
import { Box, Cloud, PACKET_TONES, UNIT_X, poly, xy } from './iso.tsx'

const SPRING = { type: 'spring', stiffness: 90, damping: 16, mass: 0.8 } as const

function vars(values: Record<string, string>): CSSProperties {
  return values as CSSProperties
}

/** A data packet gliding along a straight road, ageing from bronze to gold. */
export function Packet({
  x,
  y,
  index,
  length,
  seconds,
}: {
  x: number
  y: number
  index: number
  length: number
  seconds: number
}) {
  const [top, left, right] = PACKET_TONES[index % 3]!
  const [px, py] = xy(x, y, 0.22)
  return (
    <g
      className="kw-packet"
      transform={`translate(${px} ${py})`}
      style={vars({
        '--kw-dx': `${(UNIT_X * length).toFixed(1)}px`,
        '--kw-dy': `${(20 * length).toFixed(1)}px`,
        '--kw-dur': `${seconds}s`,
        animationDelay: `-${(index * seconds) / 3}s`,
      })}
    >
      <Box
        x={0}
        y={0}
        w={0.5}
        d={0.5}
        h={0.45}
        top={top}
        left={left}
        right={right}
        classes={['kw-pk-top', 'kw-pk-l', 'kw-pk-r']}
      />
    </g>
  )
}

export function Road({ x, y, w, d }: { x: number; y: number; w: number; d: number }) {
  const alongX = w > d
  const line = alongX
    ? poly([
        [x + 0.2, y + d / 2, 0.37],
        [x + w - 0.2, y + d / 2, 0.37],
      ])
    : poly([
        [x + w / 2, y + 0.2, 0.37],
        [x + w / 2, y + d - 0.2, 0.37],
      ])
  return (
    <g>
      <polygon
        points={poly([
          [x, y, 0.36],
          [x + w, y, 0.36],
          [x + w, y + d, 0.36],
          [x, y + d, 0.36],
        ])}
        fill="#4b5160"
      />
      <polyline className="kw-dash" points={line} fill="none" stroke="#f5efe4" strokeWidth="1.6" />
    </g>
  )
}

export function Van({
  x,
  y,
  axis,
  length,
  seconds,
}: {
  x: number
  y: number
  axis: 'x' | 'y'
  length: number
  seconds: number
}) {
  const alongY = axis === 'y'
  const w = alongY ? 0.8 : 1.7
  const d = alongY ? 1.7 : 0.8
  const dx = alongY ? -UNIT_X * length : UNIT_X * length
  return (
    <g
      className="kw-van"
      style={vars({
        '--kw-dx': `${dx.toFixed(1)}px`,
        '--kw-dy': `${(20 * length).toFixed(1)}px`,
        '--kw-dur': `${seconds}s`,
      })}
    >
      <Box x={x} y={y} w={w} d={d} h={0.2} {...DARK} />
      {alongY ? (
        <>
          <Box x={x} y={y} z={0.2} w={w} d={1.1} h={0.8} {...WHITE} />
          <Box x={x} y={y + 1.1} z={0.2} w={w} d={0.6} h={0.55} {...ORANGE} />
        </>
      ) : (
        <>
          <Box x={x} y={y} z={0.2} w={1.1} d={d} h={0.8} {...WHITE} />
          <Box x={x + 1.1} y={y} z={0.2} w={0.6} d={d} h={0.55} {...ORANGE} />
        </>
      )}
    </g>
  )
}

/** A drone that flies to whatever is selected and carries a gold packet. */
export function Drone({ x, y, paper }: { x: number; y: number; paper?: boolean }) {
  return (
    <motion.g initial={false} animate={{ x, y }} transition={SPRING}>
      <g className="kw-bob">
        <line x1="0" y1="4" x2="0" y2="16" stroke="#3a3f4a" strokeWidth="1.5" />
        {paper ? (
          <g transform="translate(-11 16)">
            <rect width="22" height="26" rx="3" fill="#fff" stroke="#e6dfd4" />
            <rect x="4" y="5" width="14" height="2.5" rx="1" fill="#ffb547" />
            <rect x="4" y="11" width="11" height="2.5" rx="1" fill="#cfd5e0" />
            <rect x="4" y="17" width="13" height="2.5" rx="1" fill="#cfd5e0" />
          </g>
        ) : (
          <rect x="-7" y="16" width="14" height="11" rx="2" fill="#f2b51d" />
        )}
        <rect x="-15" y="-4" width="30" height="9" rx="4.5" fill="#111827" />
        <line x1="-15" y1="-4" x2="-22" y2="-9" stroke="#111827" strokeWidth="2" />
        <line x1="15" y1="-4" x2="22" y2="-9" stroke="#111827" strokeWidth="2" />
        <ellipse className="kw-rotor" cx="-22" cy="-11" rx="10" ry="2" fill="#ff4b0b" />
        <ellipse className="kw-rotor" cx="22" cy="-11" rx="10" ry="2" fill="#ff4b0b" />
      </g>
    </motion.g>
  )
}

export function Sky() {
  return (
    <>
      <Cloud x={-120} y={-80} scale={0.9} delay={0} />
      <Cloud x={330} y={-95} scale={0.7} delay={9} />
      <Cloud x={120} y={-30} scale={0.5} delay={15} />
    </>
  )
}
