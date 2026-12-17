import type { EntryPatch, GameList, ListDetails, PosterOptions, Settings } from '../domain/types'

/** One change to a single list. Ids for new entries are part of the edit, so the reducer stays pure. */
export type ListEdit =
  | { kind: 'updateDetails'; patch: Partial<ListDetails> }
  | { kind: 'updatePoster'; patch: Partial<PosterOptions> }
  | { kind: 'addEntry'; entryId: string }
  | { kind: 'updateEntry'; entryId: string; patch: EntryPatch }
  | { kind: 'setCover'; entryId: string; cover: string; suggestedTitle?: string }
  | { kind: 'clearEntry'; entryId: string }
  | { kind: 'removeEntry'; entryId: string }
  | { kind: 'moveEntry'; entryId: string; offset: -1 | 1 }
  /** `entryId` is the id for a new 0–9 slot, or null to remove it. */
  | { kind: 'setNumberSlot'; entryId: string | null }

export type Action =
  | { type: 'addLists'; lists: GameList[] }
  | { type: 'selectList'; listId: string }
  | { type: 'deleteList'; listId: string }
  /** `at` is when the edit happened; it becomes the list's `updatedAt`. */
  | { type: 'editList'; listId: string; edit: ListEdit; at: number }
  | { type: 'updateSettings'; patch: Partial<Settings> }
