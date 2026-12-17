import type { GameList } from '../domain/types'
import type { PosterFrame } from './frame'
import { fillCircle, isolated } from './paint'
import { ellipsize, font } from './text'

const APP_NAME = 'Trophy Lists'
const TEXT_SIZE = 22
const DOT_RADIUS = 6
/** The author's name may use at most this share of the poster width. */
const AUTHOR_MAX_WIDTH = 0.45

/** Draws the author and the date line. Returns the y where the footer starts. */
export function drawFooter(frame: PosterFrame, list: GameList, date: Date): number {
  const { height, padding, unit } = frame
  const size = TEXT_SIZE * unit
  const baseline = height - padding * 0.8
  frame.ctx.textBaseline = 'alphabetic'

  const author = list.author.trim()
  if (author) drawAuthor(frame, author, baseline, size)
  drawCredit(frame, date, baseline, size)
  return baseline - size
}

function drawAuthor({ ctx, width, padding, unit, theme }: PosterFrame, author: string, baseline: number, size: number): void {
  fillCircle(ctx, padding + DOT_RADIUS * unit, baseline - size * 0.36, DOT_RADIUS * unit, theme.accent)
  ctx.font = font(700, size * 1.1)
  ctx.fillStyle = theme.text
  ctx.fillText(ellipsize(ctx, author, width * AUTHOR_MAX_WIDTH), padding + 22 * unit, baseline)
}

function drawCredit({ ctx, width, padding, theme }: PosterFrame, date: Date, baseline: number, size: number): void {
  const month = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  isolated(ctx, () => {
    ctx.font = font(500, size * 0.9)
    ctx.fillStyle = theme.muted
    ctx.textAlign = 'right'
    ctx.fillText(`${month}  ·  made with ${APP_NAME}`, width - padding, baseline)
  })
}
