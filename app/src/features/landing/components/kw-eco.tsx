import { memo } from 'react'
import type { KwCopy } from '../i18n/kworks-copy.ts'
import { Box, LeftFace, UNIT_X } from './iso.tsx'
import { ORANGE, SLATE, WHITE } from './kw-buildings.tsx'

type Product = KwCopy['ecosystem']['products'][number]

const SPACING = 2.9
const WIDTH = 2.2
const HEIGHTS = [1.9, 1.5, 1.7, 1.4, 1.2, 1.0] as const

/** Footprint of house `index` so the camera can find the district. */
export function houseX(index: number, originX: number): number {
  return originX + index * SPACING
}

interface HouseProps {
  product: Product
  index: number
  x: number
  y: number
}

function House({ product, index, x, y }: HouseProps) {
  const h = HEIGHTS[index % HEIGHTS.length]!
  const tone = product.live ? WHITE : SLATE
  const roof = product.live ? ORANGE : SLATE
  return (
    <g>
      <Box x={x} y={y} w={WIDTH} d={WIDTH} h={h} top={roof.top} left={tone.left} right={tone.right}>
        <LeftFace x={x} y={y + WIDTH} z={h - 0.35}>
          <text
            x={WIDTH * UNIT_X * 0.5}
            y="5"
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill={product.live ? '#d63a00' : '#e5e7eb'}
          >
            {product.name}
          </text>
        </LeftFace>
        <LeftFace x={x + 0.7} y={y + WIDTH} z={0.7}>
          <rect width="26" height="34" rx="4" fill={product.live ? '#ff7a2e' : '#2b303a'} />
        </LeftFace>
      </Box>
      <Box x={x + 0.3} y={y + 0.3} z={h} w={0.5} d={0.5} h={0.35} {...SLATE} />
    </g>
  )
}

interface DistrictProps {
  products: readonly Product[]
  x: number
  y: number
}

/** A row of small buildings, one per Kworks product. */
export const EcoDistrict = memo(function EcoDistrict({ products, x, y }: DistrictProps) {
  return (
    <g>
      {products.map((product, index) => (
        <House key={product.name} product={product} index={index} x={houseX(index, x)} y={y} />
      ))}
    </g>
  )
})
