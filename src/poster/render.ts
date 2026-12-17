import { posterEntries } from '../domain/list'
import type { GameList } from '../domain/types'
import { loadImage } from '../services/images'
import { drawBackground } from './background'
import { ensureFonts } from './fonts'
import { drawFooter } from './footer'
import { createFrame, type PosterFrame } from './frame'
import { drawHeader } from './header'
import { placeTiles, type Area } from './layout'
import { isolated } from './paint'
import { drawTile } from './tile'
import { SANS, font } from './text'

export interface RenderResult {
  /** Covers that are set but could not be loaded. */
  missingCovers: number
}

export interface RenderOptions {
  /** Lets a caller drop a render that a newer one has replaced while covers were loading. */
  isStale?: () => boolean
  /** The date shown in the footer. */
  date?: Date
}

/** Spacing in layout units (see `PosterFrame.unit`). */
const GAP = { headerToGrid: 40, gridToFooter: 32, tiles: 22, tilesInBigLists: 14 }
const BIG_LIST = 12

/**
 * Draws the poster for `list` onto `canvas` at full resolution.
 * Returns null when the render became stale before drawing.
 */
export async function renderPoster(canvas: HTMLCanvasElement, list: GameList, options: RenderOptions = {}): Promise<RenderResult | null> {
  const { isStale = () => false, date = new Date() } = options
  const items = posterEntries(list)
  await ensureFonts()
  const images = await Promise.all(items.map((entry) => loadImage(entry.cover)))
  if (isStale()) return null

  const frame = createFrame(canvas, list)
  drawBackground(frame)
  const headerBottom = drawHeader(frame, list, items)
  const footerTop = drawFooter(frame, list, date)

  const top = headerBottom + GAP.headerToGrid * frame.unit
  const area = { x: frame.padding, y: top, width: frame.width - frame.padding * 2, height: footerTop - GAP.gridToFooter * frame.unit - top }
  const gap = (items.length > BIG_LIST ? GAP.tilesInBigLists : GAP.tiles) * frame.unit
  const boxes = items.length && area.height > 0 ? placeTiles(items.length, area, frame.shape.ratio, gap) : []

  if (boxes.length) boxes.forEach((box, index) => drawTile(frame, { box, entry: items[index], image: images[index], index }))
  else drawEmptyMessage(frame, area)

  return { missingCovers: items.filter((entry, i) => entry.cover && !images[i]).length }
}

function drawEmptyMessage({ ctx, unit, theme }: PosterFrame, area: Area): void {
  isolated(ctx, () => {
    ctx.font = font(500, 30 * unit, SANS)
    ctx.fillStyle = theme.muted
    ctx.textAlign = 'center'
    ctx.fillText('Add games to see them here', area.x + area.width / 2, area.y + Math.max(area.height, 0) / 2)
  })
}
