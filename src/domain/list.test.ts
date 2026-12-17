import { describe, expect, it } from 'vitest'
import {
  addEntry,
  clearEntry,
  createList,
  duplicateList,
  hasNumberSlot,
  moveEntry,
  newEntryFor,
  numberSlotInUse,
  posterEntries,
  progressLabel,
  progressOf,
  setCover,
  setNumberSlot,
  statusCounts,
  updateEntry,
} from './list'
import { NUMBER_SLOT } from './templates'
import { testCreation } from './testing'
import type { GameList } from './types'

/** A free list with the given titles. */
function freeList(...titles: string[]): GameList {
  const creation = testCreation()
  let list = createList('custom', creation)
  for (const title of titles) list = addEntry(list, { ...newEntryFor(list, creation.newId()), title })
  return list
}

const titles = (list: GameList) => list.entries.map((entry) => entry.title)

describe('createList', () => {
  it('creates one slot per letter for A–Z lists', () => {
    const list = createList('az', testCreation())
    expect(list.entries.map((entry) => entry.slot).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    expect(list.entries.every((entry) => entry.status === 'planned')).toBe(true)
    expect(list.poster.dimUnfinished).toBe(true)
  })

  it('starts free lists empty and titles them with the year', () => {
    const list = createList('year', testCreation(Date.UTC(2026, 5, 1)))
    expect(list.entries).toEqual([])
    expect(list.title).toBe('My 2026 in Games')
  })
})

it('duplicates a list with new ids', () => {
  const original = freeList('one')
  const copy = duplicateList(original, { newId: () => 'copy', now: 1 })
  expect(copy).toMatchObject({ id: 'copy', title: 'My Game List (copy)', createdAt: 1 })
  expect(copy.entries[0]).toMatchObject({ id: 'copy', title: 'one' })
  expect(original.entries[0].id).not.toBe('copy')
})

describe('editing entries', () => {
  it('moves entries and ignores moves past the ends', () => {
    const list = freeList('one', 'two', 'three')
    const moved = moveEntry(list, list.entries[2].id, -1)
    expect(titles(moved)).toEqual(['one', 'three', 'two'])
    expect(moveEntry(moved, moved.entries[0].id, -1)).toBe(moved)
  })

  it('clears a slot back to the template default', () => {
    let list = createList('az', testCreation())
    const entryId = list.entries[0].id
    list = updateEntry(list, entryId, { title: 'Astro Bot', status: 'platinum', cover: 'https://x/y.png' })
    expect(clearEntry(list, entryId).entries[0]).toMatchObject({ slot: 'A', title: '', cover: '', status: 'planned' })
  })

  it('fills in a suggested title only when the title is empty', () => {
    const list = freeList('', 'Kept')
    const [empty, named] = list.entries
    expect(setCover(list, empty.id, 'https://x/a.png', 'Found').entries[0]).toMatchObject({ title: 'Found', cover: 'https://x/a.png' })
    expect(setCover(list, named.id, 'https://x/b.png', 'Found').entries[1].title).toBe('Kept')
  })
})

describe('the 0–9 slot', () => {
  it('is added at the end and removed again', () => {
    const list = setNumberSlot(createList('az', testCreation()), 'num')
    expect(list.entries).toHaveLength(27)
    expect(list.entries.at(-1)).toMatchObject({ id: 'num', slot: NUMBER_SLOT, status: 'planned' })
    expect(hasNumberSlot(list)).toBe(true)
    expect(setNumberSlot(list, null).entries).toHaveLength(26)
  })

  it('knows when removing it would lose input', () => {
    const list = setNumberSlot(createList('az', testCreation()), 'num')
    expect(numberSlotInUse(list)).toBe(false)
    expect(numberSlotInUse(updateEntry(list, 'num', { title: '1000xRESIST' }))).toBe(true)
  })
})

describe('reading', () => {
  it('counts progress and statuses', () => {
    let list = freeList('Astro Bot', 'Bloodborne', '')
    list = updateEntry(list, list.entries[0].id, { status: 'platinum' })
    list = updateEntry(list, list.entries[1].id, { status: 'playing' })
    expect(progressOf(list.entries)).toEqual({ filled: 2, finished: 1, total: 3 })
    expect(statusCounts(list.entries)).toEqual([
      { status: 'platinum', count: 1 },
      { status: 'playing', count: 1 },
    ])
    expect(progressLabel(list)).toBe('2 games')
  })

  it('shows every slot on a poster, but only started games of free lists', () => {
    expect(posterEntries(createList('az', testCreation()))).toHaveLength(26)
    expect(posterEntries(freeList('one', ''))).toHaveLength(1)
  })
})
