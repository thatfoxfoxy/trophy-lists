import { describe, expect, it } from 'vitest'
import { createEntry } from './entry'
import { positionLabel, slotMatches, slotWarning, titlePlaceholder } from './slots'
import { NUMBER_SLOT, TEMPLATES } from './templates'

const entry = (fields: Parameters<typeof createEntry>[1]) => createEntry('e', fields)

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
  it('stays quiet for empty or matching titles and free lists', () => {
    expect(slotWarning(entry({ slot: 'A' }), TEMPLATES.az)).toBe('')
    expect(slotWarning(entry({ slot: 'A', title: 'Astro Bot' }), TEMPLATES.az)).toBe('')
    expect(slotWarning(entry({ title: 'Anything' }), TEMPLATES.custom)).toBe('')
  })

  it('explains what is wrong', () => {
    expect(slotWarning(entry({ slot: 'A', title: 'Bloodborne' }), TEMPLATES.az)).toBe("Doesn't start with “A”")
    expect(slotWarning(entry({ slot: NUMBER_SLOT, title: 'Celeste' }), TEMPLATES.az)).toBe("Doesn't start with a number")
  })
})

describe('labels', () => {
  it('labels slots, ranks and plain positions', () => {
    expect(positionLabel(entry({ slot: 'C' }), 2, TEMPLATES.az)).toBe('C')
    expect(positionLabel(entry({}), 2, TEMPLATES.proud)).toBe('#3')
    expect(positionLabel(entry({}), 2, TEMPLATES.proud, { rankPrefix: '' })).toBe('3')
    expect(positionLabel(entry({}), 2, TEMPLATES.year)).toBe('3')
  })

  it('suggests what to enter', () => {
    expect(titlePlaceholder(entry({ slot: 'E' }), TEMPLATES.az)).toBe('A game starting with E…')
    expect(titlePlaceholder(entry({ slot: NUMBER_SLOT }), TEMPLATES.az)).toBe('A game starting with a number…')
    expect(titlePlaceholder(entry({}), TEMPLATES.custom)).toBe('Game title')
  })
})
