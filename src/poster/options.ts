import type { SizeId, ThemeId, TileShapeId } from '../lib/types'

export interface PosterSize {
  label: string
  w: number
  h: number
}

export interface TileShape {
  label: string
  /** Width divided by height. */
  ratio: number
}

export interface Theme {
  label: string
  /** Background gradient stops, top-left to bottom-right. */
  bg: string[]
  text: string
  muted: string
  accent: string
  tile: string
  /** Light themes need darker status colours and overlays. */
  light?: boolean
}

export const SIZES: Record<SizeId, PosterSize> = {
  portrait: { label: 'Portrait 4:5 · 1080×1350', w: 1080, h: 1350 },
  square: { label: 'Square · 1080×1080', w: 1080, h: 1080 },
  story: { label: 'Story 9:16 · 1080×1920', w: 1080, h: 1920 },
  landscape: { label: 'Landscape 16:9 · 1920×1080', w: 1920, h: 1080 },
  a4: { label: 'Print A4 · 2480×3508', w: 2480, h: 3508 },
}

export const TILE_SHAPES: Record<TileShapeId, TileShape> = {
  portrait: { label: 'Box art (3:4)', ratio: 3 / 4 },
  square: { label: 'Square', ratio: 1 },
  wide: { label: 'Wide (16:9)', ratio: 16 / 9 },
}

export const THEMES: Record<ThemeId, Theme> = {
  midnight: { label: 'Midnight', bg: ['#090d1c', '#131b3a', '#1c2858'], text: '#f2f5ff', muted: '#9aa6c8', accent: '#5cc8ff', tile: '#1a2246' },
  aurora: { label: 'Aurora', bg: ['#160a2a', '#3b1863', '#0d5866'], text: '#fbf6ff', muted: '#c8b8dc', accent: '#7dffcf', tile: '#291644' },
  sunset: { label: 'Sunset', bg: ['#26103a', '#8e2763', '#e5793f'], text: '#fff7f0', muted: '#ffd6c2', accent: '#ffd36e', tile: '#3a1640' },
  gold: { label: 'Black & Gold', bg: ['#0a0907', '#17130c', '#272013'], text: '#f7ead0', muted: '#b9a882', accent: '#e8b85b', tile: '#2a2214' },
  neon: { label: 'Neon', bg: ['#040406', '#0a0a14', '#120a1c'], text: '#ffffff', muted: '#8f92ad', accent: '#ff4df0', tile: '#161627' },
  paper: { label: 'Paper', bg: ['#f6f1e7', '#efe7d7', '#e6dcc8'], text: '#1f1c17', muted: '#6e675b', accent: '#d9480f', tile: '#d8cdb9', light: true },
}

export const isSizeId = (v: unknown): v is SizeId => typeof v === 'string' && v in SIZES
export const isThemeId = (v: unknown): v is ThemeId => typeof v === 'string' && v in THEMES
export const isTileShapeId = (v: unknown): v is TileShapeId => typeof v === 'string' && v in TILE_SHAPES
