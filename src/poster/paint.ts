// Small, framework-free canvas helpers for shapes, colours and images.

import type { Ctx } from './frame'

/** "#5cc8ff" with alpha 0.5 becomes "rgba(92,200,255,0.5)". */
export function rgba(hex: string, alpha: number): string {
  const value = parseInt(hex.slice(1), 16)
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`
}

/** A stable hue (0–359) for a piece of text, for placeholder tiles. */
export function hashHue(text: string): number {
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return hash % 360
}

export function roundRectPath(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

export function fillCircle(ctx: Ctx, cx: number, cy: number, radius: number, color: string): void {
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

/** Draws an image like CSS `object-fit: cover`. */
export function drawImageCover(ctx: Ctx, image: HTMLImageElement, x: number, y: number, width: number, height: number): void {
  const imageWidth = image.naturalWidth || image.width
  const imageHeight = image.naturalHeight || image.height
  const scale = Math.max(width / imageWidth, height / imageHeight)
  const drawnWidth = imageWidth * scale
  const drawnHeight = imageHeight * scale
  ctx.drawImage(image, x + (width - drawnWidth) / 2, y + (height - drawnHeight) / 2, drawnWidth, drawnHeight)
}

/** Runs `draw` and then restores every canvas setting it changed (fonts, alignment, shadows, clips…). */
export function isolated(ctx: Ctx, draw: () => void): void {
  ctx.save()
  try {
    draw()
  } finally {
    ctx.restore()
  }
}
