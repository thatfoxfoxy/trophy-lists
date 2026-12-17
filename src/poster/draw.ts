// Small, framework-free canvas helpers used by the poster renderer.

import type { StatusId } from '../lib/types'

export type Ctx = CanvasRenderingContext2D

export const SANS = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif'
export const DISPLAY = '"Bebas Neue", Impact, "Arial Narrow", sans-serif'

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

/** A stable hue (0–359) for a piece of text, for placeholder tiles. */
export function hashHue(text: string): number {
  let h = 0
  for (const c of text) h = (h * 31 + c.codePointAt(0)!) >>> 0
  return h % 360
}

export function setSpacing(ctx: Ctx, px: number): void {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  r = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Draws an image like CSS `object-fit: cover`. */
export function drawCover(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const iw = img.naturalWidth || img.width
  const ih = img.naturalHeight || img.height
  const s = Math.max(w / iw, h / ih)
  ctx.drawImage(img, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s)
}

function breakLines(ctx: Ctx, text: string, maxW: number): string[] {
  const lines: string[] = []
  let cur = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const test = cur ? `${cur} ${word}` : word
    if (cur && ctx.measureText(test).width > maxW) {
      lines.push(cur)
      cur = word
    } else cur = test
  }
  if (cur) lines.push(cur)
  return lines
}

export function ellipsize(ctx: Ctx, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text
  while (text.length > 1 && ctx.measureText(text + '…').width > maxW) text = text.slice(0, -1)
  return text.trimEnd() + '…'
}

/** Word-wraps text in the current font, cutting off with an ellipsis after `maxLines`. */
export function wrapText(ctx: Ctx, text: string, maxW: number, maxLines: number): string[] {
  const lines = breakLines(ctx, text, maxW)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = lines.slice(maxLines - 1).join(' ')
    return kept.map((l) => ellipsize(ctx, l, maxW))
  }
  return lines.map((l) => ellipsize(ctx, l, maxW))
}

/** Finds the largest font size (in steps of 2px) at which the text fits in `maxLines` lines. */
export function fitText(
  ctx: Ctx,
  text: string,
  maxW: number,
  maxLines: number,
  maxSize: number,
  minSize: number,
  font: (size: number) => string,
): { size: number; lines: string[] } {
  for (let s = maxSize; s >= minSize; s -= 2) {
    ctx.font = font(s)
    const lines = breakLines(ctx, text, maxW)
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { size: s, lines }
  }
  ctx.font = font(minSize)
  return { size: minSize, lines: wrapText(ctx, text, maxW, maxLines) }
}

/** Status icons drawn as paths, so they look the same everywhere (no emoji fonts). */
export function drawStatusIcon(ctx: Ctx, status: StatusId, cx: number, cy: number, s: number, color: string): void {
  ctx.save()
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  switch (status) {
    case 'platinum': {
      // trophy cup
      ctx.moveTo(cx - 0.3 * s, cy - 0.4 * s)
      ctx.lineTo(cx + 0.3 * s, cy - 0.4 * s)
      ctx.lineTo(cx + 0.3 * s, cy - 0.14 * s)
      ctx.quadraticCurveTo(cx + 0.3 * s, cy + 0.16 * s, cx, cy + 0.16 * s)
      ctx.quadraticCurveTo(cx - 0.3 * s, cy + 0.16 * s, cx - 0.3 * s, cy - 0.14 * s)
      ctx.closePath()
      ctx.fill()
      ctx.fillRect(cx - 0.06 * s, cy + 0.12 * s, 0.12 * s, 0.18 * s)
      ctx.fillRect(cx - 0.22 * s, cy + 0.28 * s, 0.44 * s, 0.12 * s)
      ctx.lineWidth = 0.09 * s
      ctx.beginPath()
      ctx.arc(cx - 0.3 * s, cy - 0.2 * s, 0.13 * s, Math.PI * 0.5, Math.PI * 1.5)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx + 0.3 * s, cy - 0.2 * s, 0.13 * s, -Math.PI * 0.5, Math.PI * 0.5)
      ctx.stroke()
      break
    }
    case 'completed':
      ctx.lineWidth = 0.16 * s
      ctx.moveTo(cx - 0.3 * s, cy + 0.02 * s)
      ctx.lineTo(cx - 0.08 * s, cy + 0.24 * s)
      ctx.lineTo(cx + 0.32 * s, cy - 0.24 * s)
      ctx.stroke()
      break
    case 'playing':
      ctx.moveTo(cx - 0.2 * s, cy - 0.32 * s)
      ctx.lineTo(cx + 0.32 * s, cy)
      ctx.lineTo(cx - 0.2 * s, cy + 0.32 * s)
      ctx.closePath()
      ctx.fill()
      break
    case 'planned':
      ctx.lineWidth = 0.1 * s
      ctx.arc(cx, cy, 0.32 * s, 0, Math.PI * 2)
      ctx.moveTo(cx, cy - 0.18 * s)
      ctx.lineTo(cx, cy)
      ctx.lineTo(cx + 0.13 * s, cy + 0.08 * s)
      ctx.stroke()
      break
  }
  ctx.restore()
}
