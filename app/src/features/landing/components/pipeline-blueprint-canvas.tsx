import { animate, createTimeline, stagger, type JSAnimation, type Timeline } from 'animejs'
import { createDrawable, createMotionPath } from 'animejs/svg'
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { PipelineStageCopy } from '../i18n/landing-copy.ts'

export interface PipelineBlueprintCanvasProps {
  stages: readonly PipelineStageCopy[]
  sources: readonly [string, string, string]
  outputs: readonly [string, string]
  activeIndex: number
  buildSeed: number
  onSelectStage: (index: number) => void
}

const NODE_COORDS = [
  { x: 215, y: 210, accent: '#3b82f6' }, // 01 Ingest Hub
  { x: 365, y: 210, accent: '#d99156' }, // 02 Bronze
  { x: 515, y: 210, accent: '#7cb5ec' }, // 03 Silver
  { x: 665, y: 210, accent: '#0a6ad4' }, // 04 Gold
  { x: 805, y: 210, accent: '#22a4ff' }, // 05 Semantic & AI
] as const

function supportsSvgGeometry(): boolean {
  return (
    typeof SVGPathElement !== 'undefined' &&
    typeof SVGPathElement.prototype.getTotalLength === 'function'
  )
}

export function PipelineBlueprintCanvas({
  stages,
  sources,
  outputs,
  activeIndex,
  buildSeed,
  onSelectStage,
}: PipelineBlueprintCanvasProps) {
  const rootRef = useRef<SVGSVGElement | null>(null)
  const prefersReducedMotion = useReducedMotion()

  // Anime.js full pipeline construction timeline + continuous data packet flow
  useEffect(() => {
    const svgEl = rootRef.current
    if (!svgEl || prefersReducedMotion || !supportsSvgGeometry()) return

    const conduitPaths = Array.from(svgEl.querySelectorAll<SVGPathElement>('.kd-pipe-conduit'))
    const nodeGroups = Array.from(svgEl.querySelectorAll<SVGGElement>('.kd-pipe-node-group'))
    const portChips = Array.from(svgEl.querySelectorAll<SVGGElement>('.kd-pipe-port'))

    const cleanups: Array<Timeline | JSAnimation> = []

    try {
      const drawables = conduitPaths.flatMap((pathEl) => createDrawable(pathEl, 0, 0))
      const tl = createTimeline({
        defaults: { ease: 'outExpo' },
      })

      tl.add(
        portChips,
        {
          opacity: [0, 1],
          translateX: [-14, 0],
          duration: 520,
          delay: stagger(75),
        },
        0,
      )
        .add(
          drawables,
          {
            draw: ['0 0', '0 1'],
            opacity: [0.25, 1],
            duration: 950,
            delay: stagger(95),
            ease: 'inOutCubic',
          },
          110,
        )
        .add(
          nodeGroups,
          {
            opacity: [0, 1],
            scale: [0.78, 1],
            duration: 640,
            delay: stagger(105),
            ease: 'outBack(1.4)',
          },
          180,
        )

      cleanups.push(tl)

      // Continuous data-packet motion paths along the architectural conduits
      const packetConfigs = [
        { packet: '#kd-pkt-1', path: '#kd-path-ingest-mid', duration: 2200, delay: 250 },
        { packet: '#kd-pkt-2', path: '#kd-path-spine-main', duration: 2900, delay: 500 },
        { packet: '#kd-pkt-3', path: '#kd-path-lineage-arc', duration: 3200, delay: 900 },
        { packet: '#kd-pkt-4', path: '#kd-path-out-bi', duration: 2100, delay: 650 },
        { packet: '#kd-pkt-5', path: '#kd-path-out-ai', duration: 2350, delay: 1150 },
      ]

      for (const cfg of packetConfigs) {
        const pktEl = svgEl.querySelector<SVGCircleElement>(cfg.packet)
        const pathEl = svgEl.querySelector<SVGPathElement>(cfg.path)
        if (!pktEl || !pathEl) continue
        const motionSpec = createMotionPath(pathEl)
        const anim = animate(pktEl, {
          translateX: motionSpec.translateX,
          translateY: motionSpec.translateY,
          opacity: [0, 1, 1, 0],
          scale: [0.7, 1.15, 0.8],
          duration: cfg.duration,
          delay: cfg.delay,
          ease: 'inOutSine',
          loop: true,
        })
        cleanups.push(anim)
      }
    } catch {
      // Safe guard if an environment partially stubs SVG geometry
    }

    return () => {
      for (const item of cleanups) {
        item.revert()
      }
    }
  }, [buildSeed, prefersReducedMotion])

  // Anime.js active-node pulse feedback when activeIndex changes
  useEffect(() => {
    const svgEl = rootRef.current
    if (!svgEl || prefersReducedMotion) return
    const activeHalo = svgEl.querySelector<SVGCircleElement>(`#kd-node-halo-${activeIndex}`)
    if (!activeHalo) return

    const pulse = animate(activeHalo, {
      scale: [0.86, 1.14, 1],
      opacity: [0.35, 0.95, 0.68],
      duration: 680,
      ease: 'outElastic(1, .6)',
    })

    return () => {
      pulse.revert()
    }
  }, [activeIndex, prefersReducedMotion])

  return (
    <div className="kd-bezel-shell w-full">
      <div className="kd-bezel-core kd-blueprint-grid relative overflow-hidden p-3 sm:p-5">
        {/* Ambient radial depth light inside the blueprint chamber */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_55%_at_52%_50%,var(--kd-accent-soft),transparent_74%)]"
        />

        <svg
          ref={rootRef}
          viewBox="0 0 980 390"
          role="img"
          aria-label="KData interactive medallion pipeline architecture"
          className="relative z-10 h-auto w-full select-none"
        >
          <defs>
            <linearGradient id="kd-spine-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.55" />
              <stop offset="35%" stopColor="#d99156" stopOpacity="0.9" />
              <stop offset="68%" stopColor="#5aa9f8" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0a6ad4" stopOpacity="1" />
            </linearGradient>
            <radialGradient id="kd-packet-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0a6ad4" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle background reference guide tracks */}
          <g stroke="var(--kd-pipe-track)" strokeWidth="1.25" fill="none">
            <path d="M 134 98 C 174 98, 178 210, 215 210" />
            <path d="M 134 210 L 805 210" />
            <path d="M 134 322 C 174 322, 178 210, 215 210" />
            <path d="M 365 162 Q 515 74 665 162" strokeDasharray="4 5" />
            <path d="M 805 210 C 842 210, 845 128, 882 128" />
            <path d="M 805 210 C 842 210, 845 292, 882 292" />
          </g>

          {/* Anime.js Drawable Active Conduits */}
          <g fill="none" strokeLinecap="round">
            <path
              id="kd-path-ingest-top"
              className="kd-pipe-conduit"
              d="M 134 98 C 174 98, 178 210, 215 210"
              stroke="url(#kd-spine-grad)"
              strokeWidth="2.4"
            />
            <path
              id="kd-path-ingest-mid"
              className="kd-pipe-conduit"
              d="M 134 210 L 215 210"
              stroke="url(#kd-spine-grad)"
              strokeWidth="2.6"
            />
            <path
              id="kd-path-ingest-bot"
              className="kd-pipe-conduit"
              d="M 134 322 C 174 322, 178 210, 215 210"
              stroke="url(#kd-spine-grad)"
              strokeWidth="2.4"
            />
            <path
              id="kd-path-spine-main"
              className="kd-pipe-conduit"
              d="M 215 210 L 805 210"
              stroke="url(#kd-spine-grad)"
              strokeWidth="3.2"
            />
            <path
              id="kd-path-lineage-arc"
              className="kd-pipe-conduit"
              d="M 365 158 Q 515 72 665 158"
              stroke="var(--kd-accent)"
              strokeWidth="1.8"
              strokeDasharray="5 5"
            />
            <path
              id="kd-path-out-bi"
              className="kd-pipe-conduit"
              d="M 805 210 C 842 210, 845 128, 882 128"
              stroke="var(--kd-accent)"
              strokeWidth="2.5"
            />
            <path
              id="kd-path-out-ai"
              className="kd-pipe-conduit"
              d="M 805 210 C 842 210, 845 292, 882 292"
              stroke="var(--kd-accent)"
              strokeWidth="2.5"
            />
          </g>

          {/* Left Source Port Chips */}
          {[98, 210, 322].map((cy, idx) => (
            <g key={sources[idx]} className="kd-pipe-port">
              <rect
                x="18"
                y={cy - 20}
                width="116"
                height="40"
                rx="20"
                fill="var(--kd-pipe-node)"
                stroke="var(--kd-bezel-border)"
                strokeWidth="1.2"
              />
              <circle cx="36" cy={cy} r="4.5" fill="var(--kd-accent)" />
              <text x="48" y={cy + 4} fill="var(--kd-text)" fontSize="11.5" fontWeight="500">
                {sources[idx]}
              </text>
            </g>
          ))}

          {/* Lineage Governance Label on Top Arc */}
          <g className="kd-pipe-port">
            <rect
              x="442"
              y="56"
              width="146"
              height="26"
              rx="13"
              fill="var(--kd-pipe-node)"
              stroke="var(--kd-bezel-border)"
              strokeWidth="1"
            />
            <text
              x="515"
              y="73"
              textAnchor="middle"
              fill="var(--kd-accent)"
              fontSize="10.5"
              fontWeight="600"
              letterSpacing="0.06em"
            >
              COLUMN LINEAGE
            </text>
          </g>

          {/* 5 Interactive Pipeline Stage Nodes */}
          {NODE_COORDS.map((coord, idx) => {
            const stage = stages[idx]
            if (!stage) return null
            const isSelected = idx === activeIndex
            const isUnlocked = idx <= activeIndex

            return (
              <g
                key={stage.id}
                className="kd-pipe-node-group cursor-pointer"
                style={{ transformOrigin: `${coord.x}px ${coord.y}px` }}
                onClick={() => onSelectStage(idx)}
              >
                {/* Pulsing active halo */}
                <circle
                  id={`kd-node-halo-${idx}`}
                  cx={coord.x}
                  cy={coord.y}
                  r={isSelected ? 54 : 44}
                  fill={coord.accent}
                  fillOpacity={isSelected ? 0.18 : 0.06}
                  stroke={coord.accent}
                  strokeOpacity={isSelected ? 0.65 : isUnlocked ? 0.28 : 0.12}
                  strokeWidth={isSelected ? 1.8 : 1}
                  style={{ transformOrigin: `${coord.x}px ${coord.y}px` }}
                />

                {/* Machined glass node core */}
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r="36"
                  fill="var(--kd-pipe-node)"
                  stroke={isSelected ? coord.accent : 'var(--kd-bezel-border)'}
                  strokeWidth={isSelected ? 2.4 : 1.3}
                />

                {/* Inner strata diamond mark */}
                <polygon
                  points={`${coord.x},${coord.y - 15} ${coord.x + 15},${coord.y} ${coord.x},${coord.y + 15} ${coord.x - 15},${coord.y}`}
                  fill={coord.accent}
                  fillOpacity={isSelected ? 0.92 : isUnlocked ? 0.55 : 0.25}
                />

                <text
                  x={coord.x}
                  y={coord.y + 4}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10.5"
                  fontWeight="700"
                >
                  {stage.step}
                </text>

                {/* Stage badge below node */}
                <text
                  x={coord.x}
                  y={coord.y + 68}
                  textAnchor="middle"
                  fill="var(--kd-text)"
                  fontSize="12.5"
                  fontWeight={isSelected ? '700' : '500'}
                >
                  {stage.badge}
                </text>
              </g>
            )
          })}

          {/* Right Consumer Output Pills (Interactive BI & Governed AI) */}
          {[128, 292].map((cy, idx) => (
            <g key={outputs[idx]} className="kd-pipe-port">
              <rect
                x="882"
                y={cy - 22}
                width="84"
                height="44"
                rx="16"
                fill="var(--kd-pipe-node)"
                stroke="var(--kd-accent)"
                strokeOpacity="0.55"
                strokeWidth="1.4"
              />
              <text
                x="924"
                y={cy + 4}
                textAnchor="middle"
                fill="var(--kd-text)"
                fontSize="10.5"
                fontWeight="600"
              >
                {outputs[idx]}
              </text>
            </g>
          ))}

          {/* Anime.js Motion-Path Luminous Data Packets */}
          <g pointerEvents="none">
            <circle id="kd-pkt-1" cx="0" cy="0" r="6" fill="url(#kd-packet-glow)" opacity="0" />
            <circle id="kd-pkt-2" cx="0" cy="0" r="7.5" fill="url(#kd-packet-glow)" opacity="0" />
            <circle id="kd-pkt-3" cx="0" cy="0" r="5.5" fill="url(#kd-packet-glow)" opacity="0" />
            <circle id="kd-pkt-4" cx="0" cy="0" r="6" fill="url(#kd-packet-glow)" opacity="0" />
            <circle id="kd-pkt-5" cx="0" cy="0" r="6" fill="url(#kd-packet-glow)" opacity="0" />
          </g>
        </svg>
      </div>
    </div>
  )
}
