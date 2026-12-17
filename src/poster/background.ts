import type { PosterFrame } from './frame'
import { rgba } from './paint'

/** Dots per short side of the poster in the background texture. */
const DOT_GRID_DIVISIONS = 36
const DOT_RADIUS = 0.06

export function drawBackground(frame: PosterFrame): void {
  drawGradient(frame)
  drawGlows(frame)
  drawDotTexture(frame)
}

function drawGradient({ ctx, width, height, theme }: PosterFrame): void {
  const gradient = ctx.createLinearGradient(0, 0, width * 0.6, height)
  theme.background.forEach((color, i) => gradient.addColorStop(i / (theme.background.length - 1), color))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}

function drawGlows({ ctx, width, height, theme }: PosterFrame): void {
  const reach = Math.max(width, height)
  const glows = [
    { x: width * 0.92, y: height * 0.04, radius: reach * 0.65, alpha: theme.light ? 0.14 : 0.24 },
    { x: 0, y: height, radius: reach * 0.55, alpha: theme.light ? 0.06 : 0.1 },
  ]
  for (const glow of glows) {
    const gradient = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, glow.radius)
    gradient.addColorStop(0, rgba(theme.accent, glow.alpha))
    gradient.addColorStop(1, rgba(theme.accent, 0))
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
  }
}

function drawDotTexture({ ctx, width, height, theme }: PosterFrame): void {
  const step = Math.min(width, height) / DOT_GRID_DIVISIONS
  const radius = step * DOT_RADIUS
  ctx.beginPath()
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      ctx.moveTo(x + radius, y)
      ctx.arc(x, y, radius, 0, Math.PI * 2)
    }
  }
  ctx.fillStyle = rgba(theme.text, theme.light ? 0.07 : 0.045)
  ctx.fill()
}
