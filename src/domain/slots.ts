import { NUMBER_SLOT, isSlotTemplate, type Template } from './templates'
import type { Entry } from './types'

/** First letter or digit of a title, uppercased, skipping leading punctuation. */
function initialOf(title: string): string {
  return title.trim().replace(/^[^\p{L}\p{N}]+/u, '').charAt(0).toUpperCase()
}

/** Whether a title fits its slot: starts with the letter, or with a digit for the 0–9 slot. */
export function slotMatches(slot: string, title: string): boolean {
  const initial = initialOf(title)
  return slot === NUMBER_SLOT ? /\d/.test(initial) : initial === slot
}

/** Warning shown under a slot entry whose title does not fit its slot; empty when fine. */
export function slotWarning(entry: Entry, template: Template): string {
  if (!isSlotTemplate(template) || !entry.slot || !entry.title.trim() || slotMatches(entry.slot, entry.title)) return ''
  return entry.slot === NUMBER_SLOT ? "Doesn't start with a number" : `Doesn't start with “${entry.slot}”`
}

export function titlePlaceholder(entry: Entry, template: Template): string {
  if (!isSlotTemplate(template)) return 'Game title'
  return entry.slot === NUMBER_SLOT ? 'A game starting with a number…' : `A game starting with ${entry.slot}…`
}

/**
 * The short label for an entry's position: its slot ("A", "0-9"), a rank ("#1") in ranked
 * lists, or a plain position ("1").
 */
export function positionLabel(entry: Entry, index: number, template: Template, { rankPrefix = '#' } = {}): string {
  if (isSlotTemplate(template)) return entry.slot ?? ''
  return template.ranked ? `${rankPrefix}${index + 1}` : String(index + 1)
}
