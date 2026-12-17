import { isFinished } from '../domain/entry'
import { positionLabel } from '../domain/slots'
import { STATUSES } from '../domain/statuses'
import { isSlotTemplate } from '../domain/templates'
import type { Entry } from '../domain/types'
import { clamp } from '../utils/math'
import type { PosterFrame } from './frame'
import type { Area } from './layout'
import { drawImageCover, hashHue, isolated, rgba, roundRectPath } from './paint'
import { drawStatusIcon } from './status-icons'
import { DISPLAY, font, setLetterSpacing, wrapText } from './text'

export interface Tile {
  box: Area
  entry: Entry
  image: HTMLImageElement | null
  index: number
}

/** Sizes in layout units (see `PosterFrame.unit`). */
const MIN_WIDTH = {
  /** Below this a title overlay is unreadable and only hides the cover. */
  titleOverlay: 96,
  placeholderPlatform: 150,
  overlayPlatform: 170,
  /** Spelled-out status pills need a big tile; smaller ones get just the icon. */
  statusPill: 220,
}

const CORNER_RADIUS = 0.07
const DIM_OVERLAY = { light: 'rgba(246,241,231,0.62)', dark: 'rgba(5,7,15,0.62)' }

export function drawTile(frame: PosterFrame, tile: Tile): void {
  const { entry, image, box } = tile
  const title = entry.title.trim()
  const isEmpty = !title && !image
  const radius = Math.min(box.width, box.height) * CORNER_RADIUS

  drawTileBase(frame, box, radius, isEmpty)
  isolated(frame.ctx, () => {
    roundRectPath(frame.ctx, box.x, box.y, box.width, box.height, radius)
    frame.ctx.clip()
    drawTileContent(frame, tile)
    if (frame.options.dimUnfinished && !isFinished(entry) && !isEmpty) dimTile(frame, box)
    if (frame.options.showTitles && title && image && box.width >= MIN_WIDTH.titleOverlay * frame.unit) {
      drawTitleOverlay(frame, box, entry)
    }
  })
  drawTileBorder(frame, tile, radius, isEmpty)

  const label = cornerLabel(frame, tile)
  const labelSize = label && !isEmpty ? drawCornerLabel(frame, label, box) : 0
  if (frame.options.showBadges && title) drawStatusBadge(frame, entry, box, labelSize)
}

function drawTileBase({ ctx, theme, unit }: PosterFrame, box: Area, radius: number, isEmpty: boolean): void {
  isolated(ctx, () => {
    if (!isEmpty) {
      ctx.shadowColor = theme.light ? 'rgba(60,40,10,0.25)' : 'rgba(0,0,0,0.45)'
      ctx.shadowBlur = 18 * unit
      ctx.shadowOffsetY = 6 * unit
    }
    roundRectPath(ctx, box.x, box.y, box.width, box.height, radius)
    ctx.fillStyle = isEmpty ? rgba(theme.text, theme.light ? 0.05 : 0.04) : theme.tile
    ctx.fill()
  })
}

/** The cover, a generated title card, or the faint slot letter of an empty slot. */
function drawTileContent(frame: PosterFrame, { box, entry, image }: Tile): void {
  if (image) drawImageCover(frame.ctx, image, box.x, box.y, box.width, box.height)
  else if (entry.title.trim()) drawTitleCard(frame, box, entry)
  else if (entry.slot) drawEmptySlot(frame, box, entry.slot)
}

function drawEmptySlot({ ctx, theme }: PosterFrame, box: Area, slot: string): void {
  isolated(ctx, () => {
    ctx.font = font(400, box.height * (slot.length > 1 ? 0.34 : 0.5), DISPLAY)
    ctx.fillStyle = rgba(theme.text, 0.16)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(slot, box.x + box.width / 2, box.y + box.height * 0.53)
  })
}

function dimTile({ ctx, theme }: PosterFrame, box: Area): void {
  ctx.fillStyle = theme.light ? DIM_OVERLAY.light : DIM_OVERLAY.dark
  ctx.fillRect(box.x, box.y, box.width, box.height)
}

/** A coloured card with the game's title, for games without a cover. */
function drawTitleCard({ ctx, unit }: PosterFrame, { x, y, width, height }: Area, entry: Entry): void {
  const hue = hashHue(entry.title)
  const gradient = ctx.createLinearGradient(x, y, x + width, y + height)
  gradient.addColorStop(0, `hsl(${hue},48%,34%)`)
  gradient.addColorStop(1, `hsl(${(hue + 45) % 360},55%,16%)`)
  ctx.fillStyle = gradient
  ctx.fillRect(x, y, width, height)

  const size = clamp(width * 0.12, 11 * unit, 42 * unit)
  isolated(ctx, () => {
    ctx.font = font(800, size)
    const lines = wrapText(ctx, entry.title.trim(), width * 0.82, 5)
    const lineHeight = size * 1.15
    let textY = y + height / 2 - ((lines.length - 1) * lineHeight) / 2
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const line of lines) {
      ctx.fillText(line, x + width / 2, textY)
      textY += lineHeight
    }
    if (width > MIN_WIDTH.placeholderPlatform * unit && entry.platform) {
      ctx.font = font(600, size * 0.55)
      ctx.fillStyle = 'rgba(255,255,255,0.65)'
      ctx.fillText(entry.platform, x + width / 2, textY + size * 0.2)
    }
  })
}

/** The title (and platform) over a dark fade at the bottom of a cover. */
function drawTitleOverlay({ ctx, unit }: PosterFrame, { x, y, width, height }: Area, entry: Entry): void {
  const size = clamp(width * 0.085, 11 * unit, 30 * unit)
  ctx.font = font(700, size)
  const lines = wrapText(ctx, entry.title.trim(), width - size * 1.4, 2)
  const showPlatform = width > MIN_WIDTH.overlayPlatform * unit && !!entry.platform
  const platformHeight = showPlatform ? size * 1.1 : 0
  const fadeHeight = (lines.length * size * 1.2 + platformHeight + size * 0.9) * 1.9

  const fade = ctx.createLinearGradient(0, y + height - fadeHeight, 0, y + height)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(0.55, 'rgba(0,0,0,0.65)')
  fade.addColorStop(1, 'rgba(0,0,0,0.9)')
  ctx.fillStyle = fade
  ctx.fillRect(x, y + height - fadeHeight, width, fadeHeight)

  let textY = y + height - size * 0.75 - platformHeight - (lines.length - 1) * size * 1.2
  ctx.fillStyle = '#fff'
  for (const line of lines) {
    ctx.fillText(line, x + size * 0.7, textY)
    textY += size * 1.2
  }
  if (showPlatform) {
    ctx.font = font(600, size * 0.68)
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillText(entry.platform, x + size * 0.7, textY - size * 0.1)
  }
}

/** A dashed outline for empty slots, a glow for platinums. */
function drawTileBorder({ ctx, theme, unit, options }: PosterFrame, { box, entry }: Tile, radius: number, isEmpty: boolean): void {
  const isPlatinum = !!entry.title.trim() && entry.status === 'platinum' && options.showBadges
  if (!isEmpty && !isPlatinum) return
  isolated(ctx, () => {
    roundRectPath(ctx, box.x, box.y, box.width, box.height, radius)
    if (isEmpty) {
      ctx.setLineDash([8 * unit, 7 * unit])
      ctx.lineWidth = Math.max(1, 2 * unit)
      ctx.strokeStyle = rgba(theme.text, 0.25)
    } else {
      ctx.lineWidth = Math.max(2, 3 * unit)
      ctx.strokeStyle = STATUSES.platinum.color
      ctx.shadowColor = STATUSES.platinum.color
      ctx.shadowBlur = 14 * unit
    }
    ctx.stroke()
  })
}

/** Slot lists show the slot ("A", "0-9"), ranked lists the rank; other lists show nothing. */
function cornerLabel({ template }: PosterFrame, { entry, index }: Tile): string | null {
  if (!isSlotTemplate(template) && !template.ranked) return null
  return positionLabel(entry, index, template, { rankPrefix: '' }) || null
}

/** Font size per label length, so "A", "12" and "0-9" all fit the circle. */
const LABEL_FONT_SCALE = [0.7, 0.7, 0.58, 0.46]

/** Draws the label in a circle in the top-left corner. Returns the circle's diameter. */
function drawCornerLabel({ ctx, unit, theme }: PosterFrame, text: string, { x, y, width }: Area): number {
  const diameter = clamp(width * 0.22, 26 * unit, 66 * unit)
  const inset = clamp(width * 0.045, 5 * unit, 14 * unit)
  const cx = x + inset + diameter / 2
  const cy = y + inset + diameter / 2
  isolated(ctx, () => {
    ctx.shadowColor = 'rgba(0,0,0,0.4)'
    ctx.shadowBlur = 8 * unit
    ctx.beginPath()
    ctx.arc(cx, cy, diameter / 2, 0, Math.PI * 2)
    ctx.fillStyle = theme.accent
    ctx.fill()
  })
  isolated(ctx, () => {
    ctx.font = font(400, diameter * LABEL_FONT_SCALE[Math.min(text.length, 3)], DISPLAY)
    ctx.fillStyle = theme.light ? '#fff' : '#0a0d18'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, cx, cy + diameter * 0.05)
  })
  return diameter
}

/** The status icon in the top-right corner, spelled out as a pill when there is room. */
function drawStatusBadge({ ctx, unit }: PosterFrame, entry: Entry, { x, y, width }: Area, labelSize: number): void {
  const info = STATUSES[entry.status]
  const size = clamp(width * 0.17, 20 * unit, 44 * unit)
  const inset = clamp(width * 0.045, 5 * unit, 14 * unit)
  isolated(ctx, () => {
    ctx.font = font(700, size * 0.38)
    setLetterSpacing(ctx, size * 0.04)
    const pillWidth = size + ctx.measureText(info.badge).width + size * 0.5
    const isPill = width >= MIN_WIDTH.statusPill * unit && pillWidth + labelSize + inset * 3 < width
    const badgeWidth = isPill ? pillWidth : size
    const badgeX = x + width - inset - badgeWidth
    const badgeY = y + inset

    roundRectPath(ctx, badgeX, badgeY, badgeWidth, size, size / 2)
    ctx.fillStyle = 'rgba(8,10,20,0.78)'
    ctx.fill()
    drawStatusIcon(ctx, entry.status, badgeX + size / 2, badgeY + size / 2, size * 0.6, info.color)
    if (isPill) {
      ctx.fillStyle = info.color
      ctx.textBaseline = 'middle'
      ctx.fillText(info.badge, badgeX + size * 0.92, badgeY + size / 2 + unit)
    }
  })
}
