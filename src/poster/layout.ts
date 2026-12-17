export interface Grid {
  cols: number
  rows: number
  /** Tile width and height. */
  tw: number
  th: number
}

/**
 * Picks the column count that gives the biggest tiles for `n` tiles of a given aspect ratio
 * (width / height) inside an area of `aw` × `ah` with `gap` between tiles.
 */
export function bestGrid(n: number, aw: number, ah: number, ratio: number, gap: number): Grid | null {
  let best: Grid | null = null
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols)
    const tw = Math.min((aw - gap * (cols - 1)) / cols, ((ah - gap * (rows - 1)) / rows) * ratio)
    if (tw > 0 && (!best || tw > best.tw + 0.01)) best = { cols, rows, tw, th: tw / ratio }
  }
  return best
}
