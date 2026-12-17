import { progressOf, statusCounts } from '../domain/list'
import { STATUSES } from '../domain/statuses'
import { isSlotTemplate } from '../domain/templates'
import type { Entry, GameList, StatusId } from '../domain/types'
import { pluralize } from '../utils/text'
import type { PosterFrame } from './frame'
import { isolated, rgba, roundRectPath } from './paint'
import { drawStatusIcon } from './status-icons'
import { DISPLAY, fitText, font, setLetterSpacing, wrapText } from './text'

/** Sizes in layout units (see `PosterFrame.unit`). */
const SIZE = {
  kicker: 22,
  kickerSpacing: 5,
  kickerGap: 20,
  title: 136,
  /** Big lists need the room for their tiles, so their title starts smaller. */
  titleForBigLists: 112,
  titleMin: 56,
  subtitle: 30,
  subtitleGap: 12,
  statsGap: 28,
  progressText: 24,
  progressBar: 12,
  chipHeight: 46,
  chipText: 22,
  chipIcon: 24,
  chipPadding: 20,
  chipIconGap: 10,
  chipGap: 12,
} as const

const BIG_LIST = 12
const TITLE_MAX_LINES = 2
const SUBTITLE_MAX_LINES = 2

/** Draws kicker, title, subtitle and stats. Returns the y where the header ends. */
export function drawHeader(frame: PosterFrame, list: GameList, items: Entry[]): number {
  const { ctx, padding, unit, options } = frame
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  let y = drawKicker(frame, padding)
  y = drawTitle(frame, list.title.trim() || 'Untitled list', items.length > BIG_LIST, y)
  if (list.subtitle.trim()) y = drawSubtitle(frame, list.subtitle.trim(), y + SIZE.subtitleGap * unit)
  if (options.showStats) y = drawStats(frame, items, y + SIZE.statsGap * unit)
  return y
}

const contentWidth = ({ width, padding }: PosterFrame): number => width - padding * 2

function drawKicker({ ctx, padding, unit, theme, template }: PosterFrame, y: number): number {
  const size = SIZE.kicker * unit
  isolated(ctx, () => {
    ctx.font = font(700, size)
    setLetterSpacing(ctx, SIZE.kickerSpacing * unit)
    ctx.fillStyle = theme.accent
    ctx.fillText(template.name.toUpperCase(), padding, y + size * 0.8)
  })
  return y + size + SIZE.kickerGap * unit
}

function drawTitle(frame: PosterFrame, title: string, isBigList: boolean, top: number): number {
  const { ctx, padding, unit, theme } = frame
  const fit = fitText(ctx, title.toUpperCase(), {
    maxWidth: contentWidth(frame),
    maxLines: TITLE_MAX_LINES,
    maxSize: (isBigList ? SIZE.titleForBigLists : SIZE.title) * unit,
    minSize: SIZE.titleMin * unit,
    font: (size) => font(400, size, DISPLAY),
  })
  ctx.fillStyle = theme.text
  let y = top
  for (const line of fit.lines) {
    ctx.fillText(line, padding, y + fit.size * 0.78)
    y += fit.size * 0.9
  }
  return y
}

function drawSubtitle(frame: PosterFrame, subtitle: string, top: number): number {
  const { ctx, padding, unit, theme } = frame
  const size = SIZE.subtitle * unit
  ctx.font = font(500, size)
  ctx.fillStyle = theme.muted
  let y = top
  for (const line of wrapText(ctx, subtitle, contentWidth(frame), SUBTITLE_MAX_LINES)) {
    ctx.fillText(line, padding, y + size * 0.8)
    y += size * 1.3
  }
  return y
}

// ---------- stats ----------

function drawStats(frame: PosterFrame, items: Entry[], top: number): number {
  const y = isSlotTemplate(frame.template) ? drawProgress(frame, items, top) : top
  return drawStatusChips(frame, items, y)
}

/** "5 / 27 completed", a percentage and a progress bar. Only slot lists have a fixed goal. */
function drawProgress(frame: PosterFrame, items: Entry[], top: number): number {
  const { ctx, padding: x, unit, theme } = frame
  const maxWidth = contentWidth(frame)
  const { finished, total } = progressOf(items)
  const share = total ? finished / total : 0

  const textSize = SIZE.progressText * unit
  ctx.font = font(700, textSize)
  ctx.fillStyle = theme.text
  ctx.fillText(`${finished} / ${total} completed`, x, top + textSize * 0.8)
  isolated(ctx, () => {
    ctx.textAlign = 'right'
    ctx.fillStyle = theme.accent
    ctx.fillText(`${Math.round(share * 100)}%`, x + maxWidth, top + textSize * 0.8)
  })

  const barY = top + textSize + 14 * unit
  const barHeight = SIZE.progressBar * unit
  roundRectPath(ctx, x, barY, maxWidth, barHeight, barHeight / 2)
  ctx.fillStyle = rgba(theme.text, 0.12)
  ctx.fill()
  if (share > 0) {
    const gradient = ctx.createLinearGradient(x, 0, x + maxWidth, 0)
    gradient.addColorStop(0, rgba(theme.accent, 0.75))
    gradient.addColorStop(1, theme.accent)
    roundRectPath(ctx, x, barY, Math.max(barHeight, maxWidth * share), barHeight, barHeight / 2)
    ctx.fillStyle = gradient
    ctx.fill()
  }
  return barY + barHeight + 22 * unit
}

interface Chip {
  label: string
  status?: StatusId
}

function chipsFor(frame: PosterFrame, items: Entry[]): Chip[] {
  const chips: Chip[] = statusCounts(items).map(({ status, count }) => ({
    label: `${count} ${count === 1 ? STATUSES[status].one : STATUSES[status].many}`,
    status,
  }))
  if (!isSlotTemplate(frame.template)) chips.unshift({ label: pluralize(progressOf(items).filled, 'game') })
  return chips
}

/** A row of pills like "4 Platinums", stopping before one would overflow. */
function drawStatusChips(frame: PosterFrame, items: Entry[], top: number): number {
  const { ctx, padding, unit, theme } = frame
  const chips = chipsFor(frame, items)
  const height = SIZE.chipHeight * unit
  const icon = SIZE.chipIcon * unit
  const right = padding + contentWidth(frame)
  ctx.font = font(600, SIZE.chipText * unit)

  let x = padding
  for (const chip of chips) {
    const width = ctx.measureText(chip.label).width + SIZE.chipPadding * 2 * unit + (chip.status ? icon + SIZE.chipIconGap * unit : 0)
    if (x + width > right) break
    roundRectPath(ctx, x, top, width, height, height / 2)
    ctx.fillStyle = rgba(theme.text, theme.light ? 0.08 : 0.1)
    ctx.fill()

    let textX = x + SIZE.chipPadding * unit
    if (chip.status) {
      const info = STATUSES[chip.status]
      drawStatusIcon(ctx, chip.status, textX + icon / 2, top + height / 2, icon, theme.light ? info.ink : info.color)
      textX += icon + SIZE.chipIconGap * unit
    }
    isolated(ctx, () => {
      ctx.fillStyle = theme.text
      ctx.textBaseline = 'middle'
      ctx.fillText(chip.label, textX, top + height / 2 + unit)
    })
    x += width + SIZE.chipGap * unit
  }
  return chips.length ? top + height : top
}
