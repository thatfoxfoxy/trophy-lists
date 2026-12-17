import { pluralize } from '../utils/text'
import { DEFAULT_POSTER } from './poster-options'
import { clearedEntry, createEntry, hasContent, isFilled, isFinished } from './entry'
import { STATUS_IDS } from './statuses'
import { NUMBER_SLOT, TEMPLATES, isSlotTemplate, templateOf } from './templates'
import type { Creation, Entry, EntryPatch, GameList, ListDetails, PosterOptions, StatusId, TemplateId } from './types'

// ---------- creating ----------

export function createList(templateId: TemplateId, { newId, now }: Creation): GameList {
  const template = TEMPLATES[templateId]
  return {
    id: newId(),
    template: templateId,
    title: template.defaultTitle(new Date(now).getFullYear()),
    subtitle: '',
    author: '',
    createdAt: now,
    updatedAt: now,
    entries: (template.slots ?? []).map((slot) => createEntry(newId(), { slot, status: template.defaultStatus })),
    poster: { ...DEFAULT_POSTER, ...template.poster },
  }
}

/** A copy of `list` with new ids, so both can be edited separately. */
export function duplicateList(list: GameList, { newId, now }: Creation): GameList {
  return {
    ...structuredClone(list),
    id: newId(),
    title: `${list.title} (copy)`,
    createdAt: now,
    updatedAt: now,
    entries: list.entries.map((entry) => ({ ...entry, id: newId() })),
  }
}

/** A new, empty entry with the list's default status. */
export function newEntryFor(list: GameList, id: string, slot: string | null = null): Entry {
  return createEntry(id, { slot, status: templateOf(list).defaultStatus })
}

// ---------- editing (all return a new list) ----------

export const touch = (list: GameList, now: number): GameList => ({ ...list, updatedAt: now })

export const updateDetails = (list: GameList, patch: Partial<ListDetails>): GameList => ({ ...list, ...patch })

export const updatePosterOptions = (list: GameList, patch: Partial<PosterOptions>): GameList => ({
  ...list,
  poster: { ...list.poster, ...patch },
})

export const addEntry = (list: GameList, entry: Entry): GameList => ({ ...list, entries: [...list.entries, entry] })

function mapEntry(list: GameList, entryId: string, change: (entry: Entry) => Entry): GameList {
  return { ...list, entries: list.entries.map((entry) => (entry.id === entryId ? change(entry) : entry)) }
}

export const updateEntry = (list: GameList, entryId: string, patch: EntryPatch): GameList =>
  mapEntry(list, entryId, (entry) => ({ ...entry, ...patch }))

/** Sets an entry's cover. A suggested title (from a search result) fills in the title only when it is empty. */
export const setCover = (list: GameList, entryId: string, cover: string, suggestedTitle = ''): GameList =>
  mapEntry(list, entryId, (entry) => ({ ...entry, cover, title: !isFilled(entry) && suggestedTitle ? suggestedTitle : entry.title }))

export const clearEntry = (list: GameList, entryId: string): GameList =>
  mapEntry(list, entryId, (entry) => clearedEntry(entry, templateOf(list).defaultStatus))

export const removeEntry = (list: GameList, entryId: string): GameList => ({
  ...list,
  entries: list.entries.filter((entry) => entry.id !== entryId),
})

/** Swaps an entry with its neighbour; does nothing at either end of the list. */
export function moveEntry(list: GameList, entryId: string, offset: -1 | 1): GameList {
  const from = list.entries.findIndex((entry) => entry.id === entryId)
  const to = from + offset
  if (from < 0 || to < 0 || to >= list.entries.length) return list
  const entries = [...list.entries]
  ;[entries[from], entries[to]] = [entries[to], entries[from]]
  return { ...list, entries }
}

// ---------- the optional 0–9 slot ----------

export const numberSlotEntry = (list: GameList): Entry | undefined => list.entries.find((entry) => entry.slot === NUMBER_SLOT)

export const hasNumberSlot = (list: GameList): boolean => numberSlotEntry(list) !== undefined

/** Adds an empty 0–9 slot (always last) with the given id, or removes the slot when `entryId` is null. */
export function setNumberSlot(list: GameList, entryId: string | null): GameList {
  const others = list.entries.filter((entry) => entry.slot !== NUMBER_SLOT)
  return { ...list, entries: entryId ? [...others, newEntryFor(list, entryId, NUMBER_SLOT)] : others }
}

/** Whether removing the 0–9 slot would throw away something the user entered. */
export function numberSlotInUse(list: GameList): boolean {
  const entry = numberSlotEntry(list)
  return !!entry && hasContent(entry)
}

// ---------- reading ----------

/** The entries that appear on the poster: every slot, or the started games of a free list. */
export function posterEntries(list: GameList): Entry[] {
  return isSlotTemplate(templateOf(list)) ? list.entries : list.entries.filter(hasContent)
}

export interface Progress {
  filled: number
  finished: number
  total: number
}

export function progressOf(entries: readonly Entry[]): Progress {
  return { filled: entries.filter(isFilled).length, finished: entries.filter(isFinished).length, total: entries.length }
}

/** Short progress text: "6/27" for slot lists, "5 games" for free lists. */
export function progressLabel(list: GameList): string {
  const { filled, total } = progressOf(list.entries)
  return isSlotTemplate(templateOf(list)) ? `${filled}/${total}` : pluralize(filled, 'game')
}

export interface StatusCount {
  status: StatusId
  count: number
}

/** How many filled-in entries have each status, in status order, leaving out zeros. */
export function statusCounts(entries: readonly Entry[]): StatusCount[] {
  const filled = entries.filter(isFilled)
  return STATUS_IDS.map((status) => ({ status, count: filled.filter((e) => e.status === status).length })).filter(
    ({ count }) => count > 0,
  )
}
