import { describe, expect, it } from 'vitest'
import { bestGrid, placeTiles } from './layout'

describe('bestGrid', () => {
  it('fits all tiles inside the area', () => {
    for (const count of [1, 5, 26, 27, 69]) {
      const grid = bestGrid(count, { width: 952, height: 900 }, 3 / 4, 14)!
      expect(grid.columns * grid.rows).toBeGreaterThanOrEqual(count)
      expect(grid.columns * grid.tileWidth + (grid.columns - 1) * 14).toBeLessThanOrEqual(952 + 0.001)
      expect(grid.rows * grid.tileHeight + (grid.rows - 1) * 14).toBeLessThanOrEqual(900 + 0.001)
    }
  })

  it('uses one row for a few wide tiles in a wide area', () => {
    expect(bestGrid(3, { width: 1800, height: 400 }, 16 / 9, 20)).toMatchObject({ columns: 3, rows: 1 })
  })

  it('picks the layout with the biggest tiles', () => {
    expect(bestGrid(4, { width: 200, height: 200 }, 1, 0)).toEqual({ columns: 2, rows: 2, tileWidth: 100, tileHeight: 100 })
  })

  it('returns null when nothing fits', () => {
    expect(bestGrid(4, { width: 0, height: 0 }, 1, 10)).toBeNull()
  })
})

describe('placeTiles', () => {
  const area = { x: 0, y: 0, width: 300, height: 200 }

  it('centres an incomplete last row', () => {
    const tiles = placeTiles(3, area, 1, 0)
    expect(tiles).toHaveLength(3)
    // 2 columns of 100px; the single tile on row two sits in the middle.
    expect(tiles[2].x).toBe(100)
    expect(tiles[2].y).toBe(100)
  })

  it('returns nothing for an area without room', () => {
    expect(placeTiles(3, { ...area, height: 0 }, 1, 0)).toEqual([])
  })
})
