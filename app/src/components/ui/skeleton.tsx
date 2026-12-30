import type { CSSProperties } from 'react'

/** Shimmering placeholder; the sweep is a transform, so it stays on the compositor. */
export function Skeleton({
  width,
  height = 14,
  className = '',
}: {
  width?: number | string
  height?: number | string
  className?: string
}) {
  const style: CSSProperties = { width, height }
  return <span aria-hidden className={`skel ${className}`} style={style} />
}
