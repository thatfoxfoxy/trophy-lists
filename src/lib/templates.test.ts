import { describe, expect, it } from 'vitest'
import { NUMBER_SLOT, TEMPLATES, createEntry, createList, slotMatches, slotWarning } from './templates'

describe('createList', () => {
  it('creates one slot per letter for A–Z lists', () => {
    const list = createList('az')
    expect(list.entries.map((e) => e.slot).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    expect(list.entries.every((e) => e.status === 'planned')).toBe(true)
    expect(list.poster.dimUnfinished).toBe(true)
  })

  it('starts free lists empty', () => {
    expect(createList('year').entries).toEqual([])
  })
})

describe('slotMatches', () => {
  it('matches the first letter, ignoring case and leading punctuation', () => {
    expect(slotMatches('A', 'Astro Bot')).toBe(true)
    expect(slotMatches('A', 'astro bot')).toBe(true)
    expect(slotMatches('S', '"Sekiro"')).toBe(true)
    expect(slotMatches('B', 'Astro Bot')).toBe(false)
  })

  it('matches any digit for the 0–9 slot', () => {
    expect(slotMatches(NUMBER_SLOT, '1000xRESIST')).toBe(true)
    expect(slotMatches(NUMBER_SLOT, '2064: Read Only Memories')).toBe(true)
    expect(slotMatches(NUMBER_SLOT, 'Celeste')).toBe(false)
  })
})

describe('slotWarning', () => {
  const az = TEMPLATES.az
  it('stays quiet for empty or matching titles and free lists', () => {
    expect(slotWarning(createEntry({ slot: 'A' }), az)).toBe('')
    expect(slotWarning(createEntry({ slot: 'A', title: 'Astro Bot' }), az)).toBe('')
    expect(slotWarning(createEntry({ title: 'Anything' }), TEMPLATES.custom)).toBe('')
  })

  it('explains what is wrong', () => {
    expect(slotWarning(createEntry({ slot: 'A', title: 'Bloodborne' }), az)).toBe("Doesn't start with “A”")
    expect(slotWarning(createEntry({ slot: NUMBER_SLOT, title: 'Celeste' }), az)).toBe("Doesn't start with a number")
  })
})
