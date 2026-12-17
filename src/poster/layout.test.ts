import { describe, expect, it } from 'vitest'
import { bestGrid } from './layout'

describe('bestGrid', () => {
  it('fits all tiles inside the area', () => {
    for (const n of [1, 5, 26, 27, 69]) {
      const g = bestGrid(n, 952, 900, 3 / 4, 14)!
      expect(g.cols * g.rows).toBeGreaterThanOrEqual(n)
      expect(g.cols * g.tw + (g.cols - 1) * 14).toBeLessThanOrEqual(952 + 0.001)
      expect(g.rows * g.th + (g.rows - 1) * 14).toBeLessThanOrEqual(900 + 0.001)
    }
  })

  it('uses one row for a few wide tiles in a wide area', () => {
    expect(bestGrid(3, 1800, 400, 16 / 9, 20)).toMatchObject({ cols: 3, rows: 1 })
  })

  it('returns null when nothing fits', () => {
    expect(bestGrid(4, 0, 0, 1, 10)).toBeNull()
  })
})
