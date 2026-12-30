import type { Theme } from '../../../app/providers/theme-provider.tsx'

export interface ChartPalette {
  readonly ink: string
  readonly muted: string
  readonly line: string
  readonly panel: string
  readonly warn: string
  readonly series: readonly string[]
}

const LIGHT: ChartPalette = {
  ink: '#0c1d31',
  muted: '#586d85',
  line: '#dde4ec',
  panel: '#ffffff',
  warn: '#e0a21b',
  series: ['#0a6ad4', '#0fa39a', '#e0a21b', '#4f6f95', '#e5584f', '#6fb1f5'],
}

const DARK: ChartPalette = {
  ink: '#e8f0fa',
  muted: '#8ea3bd',
  line: '#1d2c42',
  panel: '#0b1422',
  warn: '#f0b429',
  series: ['#5aa9ff', '#2ec4b6', '#f0b429', '#8aa4c4', '#ff7a70', '#9ccaff'],
}

export const paletteFor = (theme: Theme): ChartPalette => (theme === 'dark' ? DARK : LIGHT)

export const FONT = "'Be Vietnam Pro', system-ui, sans-serif"

/** Motion is switched off for people who asked their system for less of it. */
export const animationOn = (): boolean =>
  typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const tooltipBase = (p: ChartPalette) => ({
  backgroundColor: p.panel,
  borderColor: p.line,
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { color: p.ink, fontFamily: FONT, fontSize: 12 },
  extraCssText: 'border-radius:12px;box-shadow:0 12px 32px -12px rgb(7 20 40 / .35);',
})
