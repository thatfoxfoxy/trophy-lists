// Canvas text helpers: fonts, wrapping and fitting.

import type { Ctx } from './frame'

export const SANS = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
export const DISPLAY = '"Bebas Neue", Impact, "Arial Narrow", sans-serif'

const FIT_STEP = 2
const ELLIPSIS = '…'

/** A CSS font shorthand, e.g. `font(700, 24)` → "700 24px Inter, …". */
export const font = (weight: number, size: number, family = SANS): string => `${weight} ${size}px ${family}`

export function setLetterSpacing(ctx: Ctx, px: number): void {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`
}

function breakLines(ctx: Ctx, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let current = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word
    if (current && ctx.measureText(candidate).width > maxWidth) {
      lines.push(current)
      current = word
    } else {
      current = candidate
    }
  }
  if (current) lines.push(current)
  return lines
}

/** Shortens text with an ellipsis until it fits `maxWidth` in the current font. */
export function ellipsize(ctx: Ctx, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let shortened = text
  while (shortened.length > 1 && ctx.measureText(shortened + ELLIPSIS).width > maxWidth) shortened = shortened.slice(0, -1)
  return shortened.trimEnd() + ELLIPSIS
}

/** Word-wraps text in the current font, cutting off with an ellipsis after `maxLines`. */
export function wrapText(ctx: Ctx, text: string, maxWidth: number, maxLines: number): string[] {
  const lines = breakLines(ctx, text, maxWidth)
  const kept = lines.length > maxLines ? [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(' ')] : lines
  return kept.map((line) => ellipsize(ctx, line, maxWidth))
}

export interface FitTextOptions {
  maxWidth: number
  maxLines: number
  maxSize: number
  minSize: number
  /** The font for a given size. */
  font: (size: number) => string
}

/** Finds the largest font size at which the text fits in `maxLines` lines, and sets that font. */
export function fitText(ctx: Ctx, text: string, options: FitTextOptions): { size: number; lines: string[] } {
  const { maxWidth, maxLines, maxSize, minSize } = options
  for (let size = maxSize; size >= minSize; size -= FIT_STEP) {
    ctx.font = options.font(size)
    const lines = breakLines(ctx, text, maxWidth)
    if (lines.length <= maxLines && lines.every((line) => ctx.measureText(line).width <= maxWidth)) return { size, lines }
  }
  ctx.font = options.font(minSize)
  return { size: minSize, lines: wrapText(ctx, text, maxWidth, maxLines) }
}
