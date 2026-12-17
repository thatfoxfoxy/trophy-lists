import { isUploadedCover } from '../domain/entry'

const imageCache = new Map<string, Promise<HTMLImageElement | null>>()

/** Resolves to an image usable on a canvas, or null when it cannot be loaded (or its host blocks CORS). */
export function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  const cached = imageCache.get(src)
  if (cached) return cached

  const pending = new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image()
    // Without CORS the canvas becomes "tainted" and can no longer be downloaded.
    if (!isUploadedCover(src)) image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => {
      imageCache.delete(src) // allow a retry later
      resolve(null)
    }
    image.src = src
  })
  imageCache.set(src, pending)
  return pending
}
