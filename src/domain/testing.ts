// Helpers for tests only; never imported by app code.

import type { Creation } from './types'

/** Predictable ids ("id-1", "id-2", …) and a fixed time, so tests are repeatable. */
export function testCreation(now = Date.UTC(2026, 0, 15)): Creation {
  let counter = 0
  return { newId: () => `id-${++counter}`, now }
}
