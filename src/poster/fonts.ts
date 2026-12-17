const FONT_TIMEOUT_MS = 3000
const POSTER_FONTS = ['400 40px "Bebas Neue"', '500 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter']

let fontsReady: Promise<unknown> | undefined

/** Canvas text only uses web fonts once they are loaded, so wait for them (but not forever). */
export function ensureFonts(): Promise<unknown> {
  fontsReady ??= Promise.race([
    Promise.all(POSTER_FONTS.map((spec) => document.fonts.load(spec).catch(() => null))),
    new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS)),
  ])
  return fontsReady
}
