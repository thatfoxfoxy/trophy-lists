// Pure layout maths for the tile grid; no canvas involved, so it is easy to test.

export interface Area {
  x: number
  y: number
  width: number
  height: number
}

export interface Grid {
  columns: number
  rows: number
  tileWidth: number
  tileHeight: number
}

/** Tiles must grow by more than this to beat a grid with fewer columns, which avoids float noise. */
const MIN_IMPROVEMENT = 0.01

/**
 * Picks the column count that gives the biggest tiles for `count` tiles of a given aspect `ratio`
 * (width / height) inside `area`, with `gap` between tiles. Returns null when nothing fits.
 */
export function bestGrid(count: number, area: Pick<Area, 'width' | 'height'>, ratio: number, gap: number): Grid | null {
  let best: Grid | null = null
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns)
    const widthPerTile = (area.width - gap * (columns - 1)) / columns
    const widthFromHeight = ((area.height - gap * (rows - 1)) / rows) * ratio
    const tileWidth = Math.min(widthPerTile, widthFromHeight)
    if (tileWidth > 0 && (!best || tileWidth > best.tileWidth + MIN_IMPROVEMENT)) {
      best = { columns, rows, tileWidth, tileHeight: tileWidth / ratio }
    }
  }
  return best
}

/** The box of every tile: the grid is centred vertically, and an incomplete last row horizontally. */
export function placeTiles(count: number, area: Area, ratio: number, gap: number): Area[] {
  const grid = bestGrid(count, area, ratio, gap)
  if (!grid) return []
  const { columns, rows, tileWidth, tileHeight } = grid
  const gridHeight = rows * tileHeight + (rows - 1) * gap
  const top = area.y + Math.max(0, (area.height - gridHeight) / 2)

  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns)
    const column = index % columns
    const tilesInRow = row === rows - 1 ? count - row * columns : columns
    const rowWidth = tilesInRow * tileWidth + (tilesInRow - 1) * gap
    return {
      x: area.x + (area.width - rowWidth) / 2 + column * (tileWidth + gap),
      y: top + row * (tileHeight + gap),
      width: tileWidth,
      height: tileHeight,
    }
  })
}
