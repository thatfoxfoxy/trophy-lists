import { isKeyOf, keysOf } from '../utils/guards'
import type { StatusId } from './types'

export interface StatusInfo {
  label: string
  /** Chip text for one game, e.g. "1 Platinum". */
  one: string
  /** Chip text for several games, e.g. "3 Platinums". */
  many: string
  /** Uppercase badge text on posters. */
  badge: string
  /** Colour on dark surfaces. */
  color: string
  /** Colour on light poster themes. */
  ink: string
}

export const STATUSES: Record<StatusId, StatusInfo> = {
  platinum: { label: 'Platinum', one: 'Platinum', many: 'Platinums', badge: 'PLATINUM', color: '#a6dcff', ink: '#1f6fae' },
  completed: { label: 'Completed', one: 'Completed', many: 'Completed', badge: 'COMPLETED', color: '#f6c453', ink: '#a5670f' },
  playing: { label: 'In progress', one: 'In progress', many: 'In progress', badge: 'PLAYING', color: '#6ee7a8', ink: '#23875a' },
  planned: { label: 'Planned', one: 'Planned', many: 'Planned', badge: 'PLANNED', color: '#a3acbf', ink: '#5d6577' },
}

export const STATUS_IDS = keysOf(STATUSES)
export const isStatusId = isKeyOf(STATUSES)

const DONE_STATUSES: ReadonlySet<StatusId> = new Set(['platinum', 'completed'])

/** Whether a status counts as finished for progress and dimming. */
export const isDoneStatus = (status: StatusId): boolean => DONE_STATUSES.has(status)
