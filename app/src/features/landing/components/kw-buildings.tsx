import type { CSSProperties, ReactNode } from 'react'
import { Box, COS, LeftFace, RightFace, S, xy } from './iso.tsx'

export const WHITE = { top: '#ffffff', left: '#f1eee8', right: '#e0dbd1' } as const
export const ORANGE = { top: '#ff9a55', left: '#ff7a2e', right: '#d63a00' } as const
export const SLATE = { top: '#5a6171', left: '#434958', right: '#343946' } as const
export const DARK = { top: '#3a3f4a', left: '#2b303a', right: '#20242c' } as const

export interface BuildingProps {
  x: number
  y: number
  active?: boolean
  dim?: boolean
  onSelect?: () => void
}

interface BldProps {
  active?: boolean
  dim?: boolean
  onSelect?: () => void
  children: ReactNode
}

/** Wraps a building so it lifts and glows when selected. */
export function Bld({ active, dim, onSelect, children }: BldProps) {
  return (
    <g
      className="kw-bld"
      data-active={active || undefined}
      data-dim={dim || undefined}
      onPointerEnter={onSelect}
      onClick={onSelect}
    >
      {children}
    </g>
  )
}

const delay = (seconds: number): CSSProperties => ({ animationDelay: `-${seconds}s` })

/** Server hall: racks with blinking lights. */
export function DataHall({ x, y, ...state }: BuildingProps) {
  const w = 2.6
  const width = w * COS * S
  const colors = ['#2dd4bf', '#ff6a1a', '#5b9dff', '#2dd4bf']
  return (
    <Bld {...state}>
      <Box x={x} y={y} w={w} d={2.6} h={1.7} {...WHITE} />
      <Box x={x + 0.2} y={y + 0.2} z={1.7} w={0.8} d={0.8} h={0.3} {...DARK} />
      <LeftFace x={x} y={y + 2.6} z={1.7}>
        {[0, 1, 2, 3, 4].map((row) => (
          <g key={row} transform={`translate(8 ${6 + row * 12.4})`}>
            <rect width={width - 16} height="9" rx="2.5" fill="#2b303a" />
            {colors.map((color, col) => (
              <circle
                key={col}
                className="kw-led"
                style={delay(row * 0.37 + col * 0.21)}
                cx={10 + col * 9}
                cy="4.5"
                r="2.1"
                fill={color}
              />
            ))}
          </g>
        ))}
      </LeftFace>
    </Bld>
  )
}

/** Metric lab: a small bar panel that keeps recomputing. */
export function MetricLab({ x, y, ...state }: BuildingProps) {
  const heights = [18, 30, 24, 40, 50]
  return (
    <Bld {...state}>
      <Box x={x} y={y} w={2.6} d={2.6} h={1.3} {...WHITE} />
      <Box x={x + 0.5} y={y + 0.5} z={1.3} w={1.5} d={1.5} h={0.6} {...ORANGE} />
      <RightFace x={x + 2.6} y={y + 2.45} z={1.15}>
        <rect width={COS * S * 2.3} height="38" rx="4" fill="#2b303a" />
        {heights.map((height, index) => (
          <rect
            key={height}
            className="kw-bar"
            style={delay(index * 0.45)}
            x={8 + index * 14}
            y={32 - height * 0.6}
            width="9"
            height={height * 0.6}
            rx="2"
            fill={index === 4 ? '#ff6a1a' : '#ffb547'}
          />
        ))}
      </RightFace>
    </Bld>
  )
}

/** Dashboard tower: the number that everything above flows into. */
export function DashTower({ x, y, ...state }: BuildingProps) {
  const [sx] = [COS * S * 2.2]
  return (
    <Bld {...state}>
      <Box x={x} y={y} w={2.2} d={2.2} h={3} {...WHITE} />
      <Box x={x - 0.1} y={y - 0.1} z={3} w={2.4} d={2.4} h={0.18} {...ORANGE} />
      <LeftFace x={x} y={y + 2.2} z={2.7}>
        <rect x="7" y="6" width={sx - 14} height="46" rx="5" fill="#2b303a" />
        <text x="14" y="32" fontSize="21" fontWeight="800" fill="#ffd45e">
          350
        </text>
        <polyline
          className="kw-ecg"
          points={`12,45 24,40 34,43 46,34 ${sx - 12},28`}
          fill="none"
          stroke="#2dd4bf"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {[0, 1, 2].map((row) => (
          <rect
            key={row}
            x="7"
            y={62 + row * 14}
            width={sx - 14}
            height="8"
            rx="3"
            fill="#e9e2d6"
          />
        ))}
      </LeftFace>
      <RightFace x={x + 2.2} y={y + 2.2} z={2.6}>
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <g key={row}>
            <rect x="10" y={row * 17} width="12" height="9" rx="2" fill="#2b303a" opacity="0.8" />
            <rect x="34" y={row * 17} width="12" height="9" rx="2" fill="#2b303a" opacity="0.8" />
          </g>
        ))}
      </RightFace>
    </Bld>
  )
}

/** Workspace yard: containers that slide, one team per box. */
export function WorkspaceBlocks({ x, y, ...state }: BuildingProps) {
  return (
    <Bld {...state}>
      <Box x={x} y={y} w={2.6} d={1.2} h={0.9} {...ORANGE} />
      <Box x={x} y={y + 1.4} w={2.6} d={1.2} h={0.9} {...WHITE} />
      <g className="kw-slide">
        <Box x={x + 0.3} y={y} z={0.9} w={2.0} d={1.2} h={0.9} {...SLATE} />
      </g>
      <LeftFace x={x} y={y + 2.6} z={0.9}>
        {[0, 1, 2, 3, 4].map((rib) => (
          <line
            key={rib}
            x1={10 + rib * 16}
            x2={10 + rib * 16}
            y1="4"
            y2="32"
            stroke="#e0dbd1"
            strokeWidth="2"
          />
        ))}
      </LeftFace>
      <circle
        className="kw-led"
        style={delay(0.4)}
        cx={xy(x + 1.3, y + 0.6, 2.2)[0]}
        cy={xy(x + 1.3, y + 0.6, 2.2)[1]}
        r="4"
        fill="#ff6a1a"
      />
    </Bld>
  )
}

/** Guard post: a barrier arm and four role helmets. */
export function Gate({ x, y, ...state }: BuildingProps) {
  const [ax, ay] = xy(x + 1.7, y + 1.8, 0.75)
  const helmets = ['#ff6a1a', '#ffb547', '#2f7cf6', '#14b8a6']
  return (
    <Bld {...state}>
      <Box x={x} y={y} w={1.4} d={1.4} h={1.1} {...WHITE} />
      <Box x={x - 0.1} y={y - 0.1} z={1.1} w={1.6} d={1.6} h={0.14} {...ORANGE} />
      <LeftFace x={x} y={y + 1.4} z={1.0}>
        <path d="M31 6 L43 10 V24 C43 32 37 37 31 40 C25 37 19 32 19 24 V10 Z" fill="#ff6a1a" />
        <path
          d="M25 23 L30 28 L38 17"
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </LeftFace>
      <Box x={x + 1.5} y={y + 1.55} w={0.25} d={0.25} h={0.75} {...DARK} />
      <g transform={`translate(${ax} ${ay}) skewY(30)`}>
        <g className="kw-arm">
          <rect width="62" height="6" rx="3" fill="#ff4b0b" />
          {[10, 26, 42].map((stripe) => (
            <rect key={stripe} x={stripe} width="8" height="6" fill="#fff" />
          ))}
        </g>
      </g>
      {helmets.map((color, index) => {
        const [hx, hy] = xy(x + 0.2 + index * 0.33, y + 0.7, 1.55)
        return (
          <circle
            key={color}
            className="kw-bob"
            style={delay(index * 0.4)}
            cx={hx}
            cy={hy}
            r="6"
            fill={color}
          />
        )
      })}
    </Bld>
  )
}

/** Quota tank: a gauge that fills towards its limit. */
export function QuotaTank({ x, y, ...state }: BuildingProps) {
  return (
    <Bld {...state}>
      <Box x={x} y={y} w={2.2} d={2.2} h={1.9} {...WHITE} />
      <Box x={x + 0.2} y={y + 0.2} z={1.9} w={1.8} d={1.8} h={0.2} {...SLATE} />
      <LeftFace x={x} y={y + 2.2} z={1.7}>
        <rect x="14" y="6" width="26" height="58" rx="13" fill="#e9e2d6" />
        <rect className="kw-fill" x="17" y="9" width="20" height="52" rx="10" fill="#ff6a1a" />
        {[18, 30, 42].map((tick) => (
          <line key={tick} x1="44" x2="52" y1={tick} y2={tick} stroke="#9aa3b5" strokeWidth="2" />
        ))}
      </LeftFace>
      <RightFace x={x + 2.2} y={y + 2.0} z={1.2}>
        <rect width="32" height="10" rx="5" fill="#ffb547" />
      </RightFace>
    </Bld>
  )
}

/** Vault: a round door whose dial keeps turning. */
export function Vault({ x, y, ...state }: BuildingProps) {
  return (
    <Bld {...state}>
      <Box x={x} y={y} w={2.4} d={2.4} h={1.6} {...SLATE} />
      <Box x={x - 0.1} y={y - 0.1} z={1.6} w={2.6} d={2.6} h={0.16} {...DARK} />
      <LeftFace x={x} y={y + 2.4} z={1.45}>
        <circle cx="41" cy="29" r="23" fill="#2b303a" />
        <circle cx="41" cy="29" r="18" fill="#434958" stroke="#ffb547" strokeWidth="2" />
        <g className="kw-dial">
          {[0, 60, 120].map((angle) => (
            <line
              key={angle}
              x1="41"
              x2="41"
              y1="14"
              y2="44"
              stroke="#ffd45e"
              strokeWidth="3"
              strokeLinecap="round"
              transform={`rotate(${angle} 41 29)`}
            />
          ))}
        </g>
        <circle cx="41" cy="29" r="4.5" fill="#ff6a1a" />
      </LeftFace>
    </Bld>
  )
}
