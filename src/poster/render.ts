import { DONE_STATUSES, STATUSES, isFinished, templateOf, type Template } from '../lib/templates'
import type { Entry, GameList, PosterOptions } from '../lib/types'
import { ensureFonts, loadImage } from './assets'
import {
  DISPLAY,
  SANS,
  clamp,
  drawCover,
  drawStatusIcon,
  ellipsize,
  fitText,
  hashHue,
  rgba,
  roundRect,
  setSpacing,
  wrapText,
  type Ctx,
} from './draw'
import { bestGrid } from './layout'
import { SIZES, THEMES, TILE_SHAPES, type Theme, type TileShape } from './options'

const APP_NAME = 'Trophy Lists'

interface Style {
  theme: Theme
  shape: TileShape
  template: Template
  poster: PosterOptions
  /** Layout unit: 1 at 1080px, so every size scales the same design. */
  u: number
}

interface Area {
  x: number
  y: number
  w: number
  h: number
}

export interface RenderResult {
  /** Covers that are set but could not be loaded. */
  missing: number
}

/** The entries that appear on the poster: every slot, or the filled-in games of a free list. */
export function posterEntries(list: GameList): Entry[] {
  return templateOf(list).slots ? list.entries : list.entries.filter((e) => e.title.trim() || e.cover)
}

/**
 * Draws the poster for `list` onto `canvas` at full resolution. Loading images is async, so
 * `isStale` lets a caller drop a render that a newer one has replaced. Returns null when dropped.
 */
export async function renderPoster(
  canvas: HTMLCanvasElement,
  list: GameList,
  isStale: () => boolean = () => false,
): Promise<RenderResult | null> {
  const items = posterEntries(list)
  await ensureFonts()
  const images = await Promise.all(items.map((e) => loadImage(e.cover)))
  if (isStale()) return null

  const size = SIZES[list.poster.size] ?? SIZES.portrait
  const { w: W, h: H } = size
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not supported in this browser')

  const u = Math.min(W, H) / 1080
  const pad = 64 * u
  const style: Style = {
    theme: THEMES[list.poster.theme] ?? THEMES.midnight,
    shape: TILE_SHAPES[list.poster.tile] ?? TILE_SHAPES.portrait,
    template: templateOf(list),
    poster: list.poster,
    u,
  }

  drawBackground(ctx, W, H, style.theme)
  const headerBottom = drawHeader(ctx, list, items, style, pad, W)
  const footerTop = drawFooter(ctx, list, style, pad, W, H)
  const top = headerBottom + 40 * u
  drawGrid(ctx, items, images, { x: pad, y: top, w: W - pad * 2, h: footerTop - 32 * u - top }, style)

  return { missing: items.filter((e, i) => e.cover && !images[i]).length }
}

// ---------- background, header, footer ----------

function drawBackground(ctx: Ctx, W: number, H: number, theme: Theme): void {
  const g = ctx.createLinearGradient(0, 0, W * 0.6, H)
  theme.bg.forEach((c, i) => g.addColorStop(i / (theme.bg.length - 1), c))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  const R = Math.max(W, H)
  const glow = ctx.createRadialGradient(W * 0.92, H * 0.04, 0, W * 0.92, H * 0.04, R * 0.65)
  glow.addColorStop(0, rgba(theme.accent, theme.light ? 0.14 : 0.24))
  glow.addColorStop(1, rgba(theme.accent, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  const glow2 = ctx.createRadialGradient(0, H, 0, 0, H, R * 0.55)
  glow2.addColorStop(0, rgba(theme.accent, theme.light ? 0.06 : 0.1))
  glow2.addColorStop(1, rgba(theme.accent, 0))
  ctx.fillStyle = glow2
  ctx.fillRect(0, 0, W, H)

  // faint dot grid for texture
  const step = Math.min(W, H) / 36
  const r = step * 0.06
  ctx.beginPath()
  for (let y = step / 2; y < H; y += step) {
    for (let x = step / 2; x < W; x += step) {
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, Math.PI * 2)
    }
  }
  ctx.fillStyle = rgba(theme.text, theme.light ? 0.07 : 0.045)
  ctx.fill()
}

/** Draws kicker, title, subtitle and stats. Returns the y where the header ends. */
function drawHeader(ctx: Ctx, list: GameList, items: Entry[], style: Style, pad: number, W: number): number {
  const { theme, template, u } = style
  const maxW = W - pad * 2
  let y = pad
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  const kickerSize = 22 * u
  ctx.font = `700 ${kickerSize}px ${SANS}`
  setSpacing(ctx, 5 * u)
  ctx.fillStyle = theme.accent
  ctx.fillText(template.name.toUpperCase(), pad, y + kickerSize * 0.8)
  setSpacing(ctx, 0)
  y += kickerSize + 20 * u

  // Big lists need the room for their tiles, so their title starts a bit smaller.
  const title = (list.title.trim() || 'Untitled list').toUpperCase()
  const maxTitle = (items.length > 12 ? 112 : 136) * u
  const fit = fitText(ctx, title, maxW, 2, maxTitle, 56 * u, (s) => `400 ${s}px ${DISPLAY}`)
  ctx.fillStyle = theme.text
  for (const line of fit.lines) {
    ctx.fillText(line, pad, y + fit.size * 0.78)
    y += fit.size * 0.9
  }

  if (list.subtitle.trim()) {
    const s = 30 * u
    y += 12 * u
    ctx.font = `500 ${s}px ${SANS}`
    ctx.fillStyle = theme.muted
    for (const line of wrapText(ctx, list.subtitle.trim(), maxW, 2)) {
      ctx.fillText(line, pad, y + s * 0.8)
      y += s * 1.3
    }
  }

  if (list.poster.showStats) y = drawStats(ctx, items, style, pad, y + 28 * u, maxW)
  return y
}

function drawStats(ctx: Ctx, items: Entry[], style: Style, x0: number, y: number, maxW: number): number {
  const { theme, template, u } = style
  const filled = items.filter((e) => e.title.trim())

  if (template.slots) {
    const done = filled.filter((e) => DONE_STATUSES.includes(e.status)).length
    const pct = items.length ? done / items.length : 0
    const s = 24 * u
    ctx.font = `700 ${s}px ${SANS}`
    ctx.fillStyle = theme.text
    ctx.fillText(`${done} / ${items.length} completed`, x0, y + s * 0.8)
    ctx.textAlign = 'right'
    ctx.fillStyle = theme.accent
    ctx.fillText(`${Math.round(pct * 100)}%`, x0 + maxW, y + s * 0.8)
    ctx.textAlign = 'left'
    y += s + 14 * u

    const bh = 12 * u
    roundRect(ctx, x0, y, maxW, bh, bh / 2)
    ctx.fillStyle = rgba(theme.text, 0.12)
    ctx.fill()
    if (pct > 0) {
      const g = ctx.createLinearGradient(x0, 0, x0 + maxW, 0)
      g.addColorStop(0, rgba(theme.accent, 0.75))
      g.addColorStop(1, theme.accent)
      roundRect(ctx, x0, y, Math.max(bh, maxW * pct), bh, bh / 2)
      ctx.fillStyle = g
      ctx.fill()
    }
    y += bh + 22 * u
  }

  const chips: { label: string; status?: Entry['status']; color?: string }[] = []
  if (!template.slots) chips.push({ label: `${filled.length} game${filled.length === 1 ? '' : 's'}` })
  for (const [status, info] of Object.entries(STATUSES) as [Entry['status'], (typeof STATUSES)['platinum']][]) {
    const n = filled.filter((e) => e.status === status).length
    if (n) chips.push({ label: `${n} ${n === 1 ? info.one : info.many}`, status, color: theme.light ? info.ink : info.color })
  }

  const ch = 46 * u
  const icon = 24 * u
  ctx.font = `600 ${22 * u}px ${SANS}`
  let x = x0
  for (const chip of chips) {
    const w = ctx.measureText(chip.label).width + 40 * u + (chip.status ? icon + 10 * u : 0)
    if (x + w > x0 + maxW) break
    roundRect(ctx, x, y, w, ch, ch / 2)
    ctx.fillStyle = rgba(theme.text, theme.light ? 0.08 : 0.1)
    ctx.fill()
    let tx = x + 20 * u
    if (chip.status && chip.color) {
      drawStatusIcon(ctx, chip.status, tx + icon / 2, y + ch / 2, icon, chip.color)
      tx += icon + 10 * u
    }
    ctx.fillStyle = theme.text
    ctx.textBaseline = 'middle'
    ctx.fillText(chip.label, tx, y + ch / 2 + u)
    ctx.textBaseline = 'alphabetic'
    x += w + 12 * u
  }
  return chips.length ? y + ch : y
}

/** Draws the author and date line. Returns the y where the footer starts. */
function drawFooter(ctx: Ctx, list: GameList, style: Style, pad: number, W: number, H: number): number {
  const { theme, u } = style
  const s = 22 * u
  const baseline = H - pad * 0.8
  const author = list.author.trim()
  ctx.textBaseline = 'alphabetic'
  if (author) {
    ctx.beginPath()
    ctx.arc(pad + 6 * u, baseline - s * 0.36, 6 * u, 0, Math.PI * 2)
    ctx.fillStyle = theme.accent
    ctx.fill()
    ctx.font = `700 ${s * 1.1}px ${SANS}`
    ctx.fillStyle = theme.text
    ctx.fillText(ellipsize(ctx, author, W * 0.45), pad + 22 * u, baseline)
  }
  const date = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  ctx.font = `500 ${s * 0.9}px ${SANS}`
  ctx.fillStyle = theme.muted
  ctx.textAlign = 'right'
  ctx.fillText(`${date}  ·  made with ${APP_NAME}`, W - pad, baseline)
  ctx.textAlign = 'left'
  return baseline - s
}

// ---------- tiles ----------

function drawGrid(ctx: Ctx, items: Entry[], images: (HTMLImageElement | null)[], area: Area, style: Style): void {
  const { theme, u } = style
  if (!items.length || area.h <= 0) {
    ctx.font = `500 ${30 * u}px ${SANS}`
    ctx.fillStyle = theme.muted
    ctx.textAlign = 'center'
    ctx.fillText('Add games to see them here', area.x + area.w / 2, area.y + Math.max(area.h, 0) / 2)
    ctx.textAlign = 'left'
    return
  }
  const gap = items.length > 12 ? 14 * u : 22 * u
  const grid = bestGrid(items.length, area.w, area.h, style.shape.ratio, gap)
  if (!grid) return
  const gridH = grid.rows * grid.th + (grid.rows - 1) * gap
  const y0 = area.y + Math.max(0, (area.h - gridH) / 2)
  items.forEach((entry, i) => {
    const row = Math.floor(i / grid.cols)
    const col = i % grid.cols
    // Center an incomplete last row.
    const inRow = row === grid.rows - 1 ? items.length - row * grid.cols : grid.cols
    const rowW = inRow * grid.tw + (inRow - 1) * gap
    const x = area.x + (area.w - rowW) / 2 + col * (grid.tw + gap)
    const y = y0 + row * (grid.th + gap)
    drawTile(ctx, { x, y, w: grid.tw, h: grid.th }, entry, images[i], i, style)
  })
}

function drawTile(ctx: Ctx, box: Area, e: Entry, img: HTMLImageElement | null, index: number, style: Style): void {
  const { theme, template, poster, u } = style
  const { x, y, w, h } = box
  const r = Math.min(w, h) * 0.07
  const title = e.title.trim()
  const isEmpty = !title && !img

  // drop shadow + base
  ctx.save()
  if (!isEmpty) {
    ctx.shadowColor = theme.light ? 'rgba(60,40,10,0.25)' : 'rgba(0,0,0,0.45)'
    ctx.shadowBlur = 18 * u
    ctx.shadowOffsetY = 6 * u
  }
  roundRect(ctx, x, y, w, h, r)
  ctx.fillStyle = isEmpty ? rgba(theme.text, theme.light ? 0.05 : 0.04) : theme.tile
  ctx.fill()
  ctx.restore()

  ctx.save()
  roundRect(ctx, x, y, w, h, r)
  ctx.clip()
  if (img) drawCover(ctx, img, x, y, w, h)
  else if (title) drawTitlePlaceholder(ctx, box, e, u)
  else if (e.slot) {
    ctx.font = `400 ${h * (e.slot.length > 1 ? 0.34 : 0.5)}px ${DISPLAY}`
    ctx.fillStyle = rgba(theme.text, 0.16)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(e.slot, x + w / 2, y + h * 0.53)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
  }

  if (poster.dimUnfinished && !isFinished(e) && !isEmpty) {
    ctx.fillStyle = theme.light ? 'rgba(246,241,231,0.62)' : 'rgba(5,7,15,0.62)'
    ctx.fillRect(x, y, w, h)
  }

  // On very small tiles a title is unreadable and only hides the cover.
  if (poster.showTitles && title && img && w >= 96 * u) drawTitleOverlay(ctx, box, e, u)
  ctx.restore()

  // borders
  ctx.save()
  roundRect(ctx, x, y, w, h, r)
  if (isEmpty) {
    ctx.setLineDash([8 * u, 7 * u])
    ctx.lineWidth = Math.max(1, 2 * u)
    ctx.strokeStyle = rgba(theme.text, 0.25)
    ctx.stroke()
  } else if (title && e.status === 'platinum' && poster.showBadges) {
    ctx.lineWidth = Math.max(2, 3 * u)
    ctx.strokeStyle = STATUSES.platinum.color
    ctx.shadowColor = STATUSES.platinum.color
    ctx.shadowBlur = 14 * u
    ctx.stroke()
  }
  ctx.restore()

  const cornerLabel = template.slots ? e.slot : template.ranked ? String(index + 1) : null
  const labelSize = cornerLabel && !isEmpty ? drawCornerLabel(ctx, cornerLabel, box, style) : 0
  if (poster.showBadges && title) drawStatusBadge(ctx, e, box, u, labelSize)
}

function drawTitlePlaceholder(ctx: Ctx, { x, y, w, h }: Area, e: Entry, u: number): void {
  const hue = hashHue(e.title)
  const g = ctx.createLinearGradient(x, y, x + w, y + h)
  g.addColorStop(0, `hsl(${hue},48%,34%)`)
  g.addColorStop(1, `hsl(${(hue + 45) % 360},55%,16%)`)
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)

  const s = clamp(w * 0.12, 11 * u, 42 * u)
  ctx.font = `800 ${s}px ${SANS}`
  const lines = wrapText(ctx, e.title.trim(), w * 0.82, 5)
  const lh = s * 1.15
  let ty = y + h / 2 - ((lines.length - 1) * lh) / 2
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const line of lines) {
    ctx.fillText(line, x + w / 2, ty)
    ty += lh
  }
  if (w > 150 * u && e.platform) {
    ctx.font = `600 ${s * 0.55}px ${SANS}`
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    ctx.fillText(e.platform, x + w / 2, ty + s * 0.2)
  }
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
}

function drawTitleOverlay(ctx: Ctx, { x, y, w, h }: Area, e: Entry, u: number): void {
  const s = clamp(w * 0.085, 11 * u, 30 * u)
  ctx.font = `700 ${s}px ${SANS}`
  const lines = wrapText(ctx, e.title.trim(), w - s * 1.4, 2)
  const showPlatform = w > 170 * u && !!e.platform
  const blockH = lines.length * s * 1.2 + (showPlatform ? s * 1.1 : 0) + s * 0.9
  const g = ctx.createLinearGradient(0, y + h - blockH * 1.9, 0, y + h)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(0.55, 'rgba(0,0,0,0.65)')
  g.addColorStop(1, 'rgba(0,0,0,0.9)')
  ctx.fillStyle = g
  ctx.fillRect(x, y + h - blockH * 1.9, w, blockH * 1.9)

  let ty = y + h - s * 0.75 - (showPlatform ? s * 1.1 : 0) - (lines.length - 1) * s * 1.2
  ctx.fillStyle = '#fff'
  for (const line of lines) {
    ctx.fillText(line, x + s * 0.7, ty)
    ty += s * 1.2
  }
  if (showPlatform) {
    ctx.font = `600 ${s * 0.68}px ${SANS}`
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillText(e.platform, x + s * 0.7, ty - s * 0.1)
  }
}

/** Letter (A–Z, 0-9) or rank number in the top-left corner. Returns its diameter. */
function drawCornerLabel(ctx: Ctx, text: string, { x, y, w }: Area, { theme, u }: Style): number {
  const d = clamp(w * 0.22, 26 * u, 66 * u)
  const inset = clamp(w * 0.045, 5 * u, 14 * u)
  const cx = x + inset + d / 2
  const cy = y + inset + d / 2
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.4)'
  ctx.shadowBlur = 8 * u
  ctx.beginPath()
  ctx.arc(cx, cy, d / 2, 0, Math.PI * 2)
  ctx.fillStyle = theme.accent
  ctx.fill()
  ctx.restore()
  ctx.font = `400 ${d * [0.7, 0.7, 0.58, 0.46][Math.min(text.length, 3)]}px ${DISPLAY}`
  ctx.fillStyle = theme.light ? '#fff' : '#0a0d18'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, cx, cy + d * 0.05)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  return d
}

function drawStatusBadge(ctx: Ctx, e: Entry, { x, y, w }: Area, u: number, labelSize: number): void {
  const info = STATUSES[e.status] ?? STATUSES.completed
  const size = clamp(w * 0.17, 20 * u, 44 * u)
  const inset = clamp(w * 0.045, 5 * u, 14 * u)
  ctx.font = `700 ${size * 0.38}px ${SANS}`
  setSpacing(ctx, size * 0.04)
  const pillW = size + ctx.measureText(info.short).width + size * 0.5
  // Spell out the status only on big tiles; small ones get just the icon.
  const pill = w >= 220 * u && pillW + labelSize + inset * 3 < w
  const bw = pill ? pillW : size
  const bx = x + w - inset - bw
  const by = y + inset
  roundRect(ctx, bx, by, bw, size, size / 2)
  ctx.fillStyle = 'rgba(8,10,20,0.78)'
  ctx.fill()
  drawStatusIcon(ctx, e.status, bx + size / 2, by + size / 2, size * 0.6, info.color)
  if (pill) {
    ctx.fillStyle = info.color
    ctx.textBaseline = 'middle'
    ctx.fillText(info.short, bx + size * 0.92, by + size / 2 + u)
    ctx.textBaseline = 'alphabetic'
  }
  setSpacing(ctx, 0)
}
