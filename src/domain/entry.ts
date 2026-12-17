import { isDoneStatus } from './statuses'
import type { Entry, StatusId } from './types'

export const PLATFORMS = ['PS5', 'PS4', 'PS3', 'PS Vita', 'PS VR', 'PC', 'Xbox', 'Switch', 'Mobile', 'Other']
export const DEFAULT_PLATFORM = 'PS5'

export function createEntry(id: string, fields: Partial<Omit<Entry, 'id'>> = {}): Entry {
  return { id, slot: null, title: '', platform: DEFAULT_PLATFORM, cover: '', status: 'completed', date: '', ...fields }
}

/** An entry counts as filled in once it has a title. */
export const isFilled = (entry: Entry): boolean => entry.title.trim() !== ''

export const isFinished = (entry: Entry): boolean => isFilled(entry) && isDoneStatus(entry.status)

/** Whether an entry has anything worth keeping (a title or a cover). */
export const hasContent = (entry: Entry): boolean => isFilled(entry) || entry.cover !== ''

/** Uploaded covers are stored inline as data: URLs, unlike linked covers. */
export const isUploadedCover = (cover: string): boolean => cover.startsWith('data:')

/** Empties an entry but keeps its place (id, slot and platform). */
export function clearedEntry(entry: Entry, status: StatusId): Entry {
  return { ...entry, title: '', cover: '', date: '', status }
}
