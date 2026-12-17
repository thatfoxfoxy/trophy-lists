// Status icons drawn as paths, so they look the same everywhere (no emoji fonts).
// Strategy pattern: one drawing function per status, looked up instead of switched on.

import type { StatusId } from '../domain/types'
import type { Ctx } from './frame'
import { isolated } from './paint'

/** Draws an icon centred on (cx, cy) inside a square of side `s`, using the current fill and stroke colour. */
type IconPainter = (ctx: Ctx, cx: number, cy: number, s: number) => void

const drawTrophy: IconPainter = (ctx, cx, cy, s) => {
  ctx.beginPath()
  ctx.moveTo(cx - 0.3 * s, cy - 0.4 * s)
  ctx.lineTo(cx + 0.3 * s, cy - 0.4 * s)
  ctx.lineTo(cx + 0.3 * s, cy - 0.14 * s)
  ctx.quadraticCurveTo(cx + 0.3 * s, cy + 0.16 * s, cx, cy + 0.16 * s)
  ctx.quadraticCurveTo(cx - 0.3 * s, cy + 0.16 * s, cx - 0.3 * s, cy - 0.14 * s)
  ctx.closePath()
  ctx.fill()
  ctx.fillRect(cx - 0.06 * s, cy + 0.12 * s, 0.12 * s, 0.18 * s) // stem
  ctx.fillRect(cx - 0.22 * s, cy + 0.28 * s, 0.44 * s, 0.12 * s) // base
  ctx.lineWidth = 0.09 * s
  ctx.beginPath()
  ctx.arc(cx - 0.3 * s, cy - 0.2 * s, 0.13 * s, Math.PI * 0.5, Math.PI * 1.5) // left handle
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx + 0.3 * s, cy - 0.2 * s, 0.13 * s, -Math.PI * 0.5, Math.PI * 0.5) // right handle
  ctx.stroke()
}

const drawCheck: IconPainter = (ctx, cx, cy, s) => {
  ctx.lineWidth = 0.16 * s
  ctx.beginPath()
  ctx.moveTo(cx - 0.3 * s, cy + 0.02 * s)
  ctx.lineTo(cx - 0.08 * s, cy + 0.24 * s)
  ctx.lineTo(cx + 0.32 * s, cy - 0.24 * s)
  ctx.stroke()
}

const drawPlay: IconPainter = (ctx, cx, cy, s) => {
  ctx.beginPath()
  ctx.moveTo(cx - 0.2 * s, cy - 0.32 * s)
  ctx.lineTo(cx + 0.32 * s, cy)
  ctx.lineTo(cx - 0.2 * s, cy + 0.32 * s)
  ctx.closePath()
  ctx.fill()
}

const drawClock: IconPainter = (ctx, cx, cy, s) => {
  ctx.lineWidth = 0.1 * s
  ctx.beginPath()
  ctx.arc(cx, cy, 0.32 * s, 0, Math.PI * 2)
  ctx.moveTo(cx, cy - 0.18 * s)
  ctx.lineTo(cx, cy)
  ctx.lineTo(cx + 0.13 * s, cy + 0.08 * s)
  ctx.stroke()
}

const STATUS_ICONS: Record<StatusId, IconPainter> = {
  platinum: drawTrophy,
  completed: drawCheck,
  playing: drawPlay,
  planned: drawClock,
}

export function drawStatusIcon(ctx: Ctx, status: StatusId, cx: number, cy: number, size: number, color: string): void {
  isolated(ctx, () => {
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    STATUS_ICONS[status](ctx, cx, cy, size)
  })
}
