export type StatusId = 'platinum' | 'completed' | 'playing' | 'planned'
export type TemplateId = 'az' | 'year' | 'proud' | 'backlog' | 'custom'
export type SizeId = 'portrait' | 'square' | 'story' | 'landscape' | 'a4'
export type ThemeId = 'midnight' | 'aurora' | 'sunset' | 'gold' | 'neon' | 'paper'
export type TileShapeId = 'portrait' | 'square' | 'wide'

export interface Entry {
  id: string
  /** Fixed slot of slot-based lists, e.g. "A" or "0-9"; null in free lists. */
  slot: string | null
  title: string
  platform: string
  /** An http(s) URL or a data: URL of an uploaded image; empty when unset. */
  cover: string
  status: StatusId
  /** ISO date (yyyy-mm-dd) or empty. */
  date: string
}

export interface PosterOptions {
  size: SizeId
  theme: ThemeId
  tile: TileShapeId
  showTitles: boolean
  showStats: boolean
  showBadges: boolean
  dimUnfinished: boolean
}

export interface GameList {
  id: string
  template: TemplateId
  title: string
  subtitle: string
  author: string
  createdAt: number
  updatedAt: number
  entries: Entry[]
  poster: PosterOptions
}

export interface Settings {
  rawgKey?: string
}

export interface AppState {
  lists: GameList[]
  activeId: string | null
  settings: Settings
}

/** The editable text fields of a list. */
export type ListDetails = Pick<GameList, 'title' | 'subtitle' | 'author'>
/** The fields of an entry a user can change. */
export type EntryPatch = Partial<Omit<Entry, 'id' | 'slot'>>

/**
 * What the domain needs to create new things, injected so domain code stays pure:
 * a source of unique ids and the current time.
 */
export interface Creation {
  newId: () => string
  now: number
}
