const imageCache = new Map<string, Promise<HTMLImageElement | null>>()

/** Resolves to an image usable on a canvas, or null when it cannot be loaded (or its host blocks CORS). */
export function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  let pending = imageCache.get(src)
  if (!pending) {
    pending = new Promise((resolve) => {
      const img = new Image()
      // Without CORS the canvas becomes "tainted" and can no longer be downloaded.
      if (!src.startsWith('data:')) img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => {
        imageCache.delete(src) // allow a retry later
        resolve(null)
      }
      img.src = src
    })
    imageCache.set(src, pending)
  }
  return pending
}

let fontsReady: Promise<unknown> | undefined

/** Canvas text only uses web fonts once they are loaded, so wait for them (at most 3s). */
export function ensureFonts(): Promise<unknown> {
  fontsReady ??= Promise.race([
    Promise.all(
      ['400 40px "Bebas Neue"', '500 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter'].map((font) =>
        document.fonts.load(font).catch(() => null),
      ),
    ),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ])
  return fontsReady
}
