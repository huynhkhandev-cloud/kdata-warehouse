import type { CSSProperties, ReactNode } from 'react'

interface SceneProps {
  slab: readonly string[]
  signs: readonly [string, string, string]
}

type Pt = readonly [number, number, number]

const S = 40
const COS = Math.cos(Math.PI / 6)
const OX = 330
const OY = 300

/** Isometric projection: x runs right-down, y runs left-down, z runs up. */
function xy(x: number, y: number, z: number): [number, number] {
  return [OX + (x - y) * COS * S, OY + (x + y) * 0.5 * S - z * S]
}

function poly(points: readonly Pt[]): string {
  return points
    .map(([x, y, z]) =>
      xy(x, y, z)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ')
}

interface BoxProps {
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
function Box({ x, y, z = 0, w, d, h, top, left, right, classes, children }: BoxProps) {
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

const PACKET_TONES = [
  ['#e2a872', '#bd7f45', '#a06a36'],
  ['#eef1f7', '#b9c1cf', '#a0a9ba'],
  ['#ffd45e', '#e0a52b', '#c98a12'],
] as const

function Packet({ index }: { index: number }) {
  const [top, left, right] = PACKET_TONES[index]!
  const [bx, by] = xy(-1.45, 0.75, 0.28)
  const style = { animationDelay: `-${index * 2}s` } as CSSProperties
  return (
    <g className="kw-packet" style={style} transform={`translate(${bx - OX} ${by - OY})`}>
      <Box
        x={0}
        y={0}
        w={0.8}
        d={0.8}
        h={0.7}
        top={top}
        left={left}
        right={right}
        classes={['kw-pk-top', 'kw-pk-l', 'kw-pk-r']}
      />
    </g>
  )
}

function Cloud({ x, y, scale, delay }: { x: number; y: number; scale: number; delay: number }) {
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

function Planter({ x, y }: { x: number; y: number }) {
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

const MEDALS = ['#c98a52', '#aab4c6', '#f2b51d'] as const

/** Warehouse that turns raw packets into gold ones, redrawn for KData as a living 2D scene. */
export function KwScene({ slab, signs }: SceneProps) {
  const [doorX, doorY] = xy(-1.9, 0.4, 1.7)
  const [markX, markY] = xy(1, 0.25, 1.0)
  const [slabX, slabY] = xy(-3.1, -2.95, 3.2)
  const [ventX, ventY] = xy(-2.2, -1.8, 2.7)
  const [boardX, boardY] = xy(4.18, 0.05, 2.8)
  const doorW = 1.6 * COS * S
  const doorH = 1.7 * S

  return (
    <svg
      viewBox="0 0 660 560"
      role="img"
      aria-label="Isometric warehouse turning raw packets into gold ones on a conveyor"
      className="h-auto w-full overflow-visible"
    >
      <defs>
        <linearGradient id="kw-door-in" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1d17" />
          <stop offset="1" stopColor="#ff8a3d" />
        </linearGradient>
        <linearGradient id="kw-slab" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff7a2e" />
          <stop offset="1" stopColor="#e63f00" />
        </linearGradient>
        <filter id="kw-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#1e2952" floodOpacity="0.22" />
        </filter>
      </defs>

      <Cloud x={120} y={90} scale={0.9} delay={0} />
      <Cloud x={520} y={60} scale={0.7} delay={9} />
      <Cloud x={430} y={150} scale={0.55} delay={15} />

      <g filter="url(#kw-soft)">
        <Box x={-4.2} y={-4} w={9} d={8.2} h={0.35} top="#fbf8f3" left="#e9e2d6" right="#ddd5c7" />
      </g>

      {/* Road for the delivery van, painted on the slab. */}
      <polygon
        points={poly([
          [2.5, -3.8, 0.36],
          [3.7, -3.8, 0.36],
          [3.7, 4.0, 0.36],
          [2.5, 4.0, 0.36],
        ])}
        fill="#4b5160"
      />
      <polyline
        points={poly([
          [3.1, -3.6, 0.37],
          [3.1, 3.8, 0.37],
        ])}
        fill="none"
        stroke="#f5efe4"
        strokeWidth="2"
        strokeDasharray="10 9"
      />

      {/* Orange sign behind the roof: the three verbs. */}
      <Box
        x={-3.4}
        y={-3.25}
        w={4.8}
        d={0.3}
        h={3.6}
        top="#ffa066"
        left="url(#kw-slab)"
        right="#d63a00"
      />
      <g transform={`translate(${slabX} ${slabY}) skewY(30)`} fill="#fff">
        {slab.map((word, index) => (
          <text key={word} x="0" y={index * 16} fontSize="13" fontWeight="700" letterSpacing="0.6">
            {word}
          </text>
        ))}
      </g>

      {/* Warehouse. */}
      <Box x={-2.6} y={-2.7} w={3.6} d={3.1} h={2.2} top="#ffffff" left="#f1eee8" right="#e0dbd1">
        <g transform={`translate(${doorX} ${doorY}) skewY(30)`}>
          <rect width={doorW} height={doorH} fill="url(#kw-door-in)" />
          <rect className="kw-glow" width={doorW} height={doorH} fill="#ffd45e" opacity="0.18" />
          <g className="kw-shutter">
            <rect width={doorW} height={doorH} fill="#ff6a1a" />
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <line
                key={n}
                x1="0"
                x2={doorW}
                y1={(doorH / 7) * n}
                y2={(doorH / 7) * n}
                stroke="#c83300"
                strokeWidth="1.5"
              />
            ))}
          </g>
        </g>
        <g transform={`translate(${markX} ${markY}) skewY(-30)`}>
          <text x="0" y="0" fontSize="27" fontWeight="800" fill="#111827" letterSpacing="-1">
            kdata
          </text>
          <circle cx="84" cy="-3" r="4" fill="#ff4b0b" />
        </g>
      </Box>
      <Box
        x={-2.65}
        y={-2.75}
        z={2.2}
        w={3.7}
        d={3.2}
        h={0.12}
        top="#f7f5f1"
        left="#e6e1d7"
        right="#d8d2c6"
      />

      {/* Roof vent puffing data bits. */}
      <Box
        x={-2.4}
        y={-2.0}
        z={2.32}
        w={0.5}
        d={0.5}
        h={0.35}
        top="#d8d2c6"
        left="#c5beb0"
        right="#b3ac9d"
      />
      {[
        ['#ff6a1a', 0],
        ['#2f7cf6', 1.2],
        ['#14b8a6', 2.4],
      ].map(([color, delay]) => (
        <rect
          key={color}
          className="kw-bit"
          x={ventX - 3}
          y={ventY - 3}
          width="7"
          height="7"
          rx="2"
          fill={color as string}
          style={{
            animationDelay: `-${delay}s`,
            transformBox: 'fill-box',
            transformOrigin: 'center',
          }}
        />
      ))}

      {/* Conveyor out of the door. */}
      <Box
        x={-1.85}
        y={0.4}
        w={1.5}
        d={3.3}
        h={0.28}
        top="#4b5160"
        left="#363b47"
        right="#2b303a"
      />
      <Box
        x={-1.85}
        y={0.4}
        z={0.28}
        w={0.12}
        d={3.3}
        h={0.16}
        top="#ff7a2e"
        left="#e6561a"
        right="#d63a00"
      />
      {[0, 1, 2].map((index) => (
        <Packet key={index} index={index} />
      ))}

      {/* Medal chips along the belt: bronze, silver, gold. */}
      {signs.map((label, index) => {
        const [px, py] = xy(-1.1, 1.2 + index * 1.1, 0.28)
        return (
          <g key={label} transform={`translate(${px - 126} ${py - 12})`}>
            <rect width="66" height="22" rx="11" fill="#fff" stroke="#e6dfd4" />
            <circle cx="12" cy="11" r="5" fill={MEDALS[index]} />
            <text x="23" y="15" fontSize="11" fontWeight="700" fill="#3a3f4a">
              {label}
            </text>
          </g>
        )
      })}

      <Planter x={-4.0} y={-3.0} />
      <Planter x={1.3} y={0.5} />

      {/* Delivery van driving down the road. */}
      <g className="kw-van">
        <Box
          x={2.75}
          y={-3.0}
          w={0.9}
          d={1.7}
          h={0.2}
          top="#2b303a"
          left="#2b303a"
          right="#2b303a"
        />
        <Box
          x={2.75}
          y={-3.0}
          z={0.2}
          w={0.9}
          d={1.1}
          h={0.8}
          top="#ffffff"
          left="#f1eee8"
          right="#e0dbd1"
        />
        <Box
          x={2.75}
          y={-1.9}
          z={0.2}
          w={0.9}
          d={0.6}
          h={0.55}
          top="#ff7a2e"
          left="#e6561a"
          right="#d63a00"
        />
        <polygon
          points={poly([
            [3.65, -1.85, 0.5],
            [3.65, -1.35, 0.5],
            [3.65, -1.35, 0.7],
            [3.65, -1.85, 0.7],
          ])}
          fill="#9fd0ff"
        />
      </g>

      {/* Billboard that grows the bars: the metric the packets end up in. */}
      <Box x={4.0} y={-2.7} w={0.2} d={0.2} h={0.9} top="#b9b2a5" left="#a39c8f" right="#8f8879" />
      <Box x={4.0} y={-0.1} w={0.2} d={0.2} h={0.9} top="#b9b2a5" left="#a39c8f" right="#8f8879" />
      <Box
        x={3.98}
        y={-3.0}
        z={0.9}
        w={0.2}
        d={3.2}
        h={2.0}
        top="#ffffff"
        left="#f1eee8"
        right="#ffffff"
      >
        <g transform={`translate(${boardX} ${boardY}) skewY(-30)`}>
          {[26, 44, 36, 62, 74].map((height, index) => (
            <rect
              key={height}
              className="kw-bar"
              x={10 + index * 21}
              y={82 - height}
              width="14"
              height={height}
              rx="3"
              fill={index === 4 ? '#ff4b0b' : '#ffb547'}
              style={{ animationDelay: `-${index * 0.5}s` }}
            />
          ))}
        </g>
      </Box>

      {/* Drone carrying a gold packet over the yard. */}
      <g transform="translate(150 210)">
        <g className="kw-drone">
          <line x1="0" y1="4" x2="0" y2="18" stroke="#3a3f4a" strokeWidth="1.5" />
          <rect x="-7" y="18" width="14" height="11" rx="2" fill="#f2b51d" />
          <rect x="-15" y="-4" width="30" height="9" rx="4.5" fill="#111827" />
          <line x1="-15" y1="-4" x2="-22" y2="-9" stroke="#111827" strokeWidth="2" />
          <line x1="15" y1="-4" x2="22" y2="-9" stroke="#111827" strokeWidth="2" />
          <ellipse className="kw-rotor" cx="-22" cy="-11" rx="10" ry="2" fill="#ff4b0b" />
          <ellipse className="kw-rotor" cx="22" cy="-11" rx="10" ry="2" fill="#ff4b0b" />
        </g>
      </g>
    </svg>
  )
}
