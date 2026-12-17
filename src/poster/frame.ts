import { SIZES, THEMES, TILE_SHAPES, type Theme, type TileShape } from '../domain/poster-options'
import { templateOf, type Template } from '../domain/templates'
import type { GameList, PosterOptions } from '../domain/types'

/** Poster designs are drawn for a 1080px-wide square and scaled from there. */
const BASE_SIZE = 1080
const PADDING = 64

export type Ctx = CanvasRenderingContext2D

/**
 * Parameter object holding everything the drawing functions share, so each one takes
 * a frame instead of a long list of arguments.
 */
export interface PosterFrame {
  ctx: Ctx
  width: number
  height: number
  /** Layout unit: 1 at 1080px, so every size scales the same design. Multiply all sizes by it. */
  unit: number
  padding: number
  theme: Theme
  shape: TileShape
  template: Template
  options: PosterOptions
}

/** Sizes the canvas for the list's poster size and returns the frame to draw with. */
export function createFrame(canvas: HTMLCanvasElement, list: GameList): PosterFrame {
  const { width, height } = SIZES[list.poster.size] ?? SIZES.portrait
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not supported in this browser')

  const unit = Math.min(width, height) / BASE_SIZE
  return {
    ctx,
    width,
    height,
    unit,
    padding: PADDING * unit,
    theme: THEMES[list.poster.theme] ?? THEMES.midnight,
    shape: TILE_SHAPES[list.poster.tile] ?? TILE_SHAPES.portrait,
    template: templateOf(list),
    options: list.poster,
  }
}
