import { uid } from './id'
import type { Entry, GameList, PosterOptions, StatusId, TemplateId } from './types'

const YEAR = new Date().getFullYear()
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

/** Optional extra A–Z slot for a game whose title starts with a digit. Always kept last. */
export const NUMBER_SLOT = '0-9'

export const PLATFORMS = ['PS5', 'PS4', 'PS3', 'PS Vita', 'PS VR', 'PC', 'Xbox', 'Switch', 'Mobile', 'Other']

export interface StatusInfo {
  label: string
  one: string
  many: string
  /** Uppercase badge text on posters. */
  short: string
  /** Colour on dark surfaces. */
  color: string
  /** Colour on light poster themes. */
  ink: string
}

export const STATUSES: Record<StatusId, StatusInfo> = {
  platinum: { label: 'Platinum', one: 'Platinum', many: 'Platinums', short: 'PLATINUM', color: '#a6dcff', ink: '#1f6fae' },
  completed: { label: 'Completed', one: 'Completed', many: 'Completed', short: 'COMPLETED', color: '#f6c453', ink: '#a5670f' },
  playing: { label: 'In progress', one: 'In progress', many: 'In progress', short: 'PLAYING', color: '#6ee7a8', ink: '#23875a' },
  planned: { label: 'Planned', one: 'Planned', many: 'Planned', short: 'PLANNED', color: '#a3acbf', ink: '#5d6577' },
}

export const STATUS_IDS = Object.keys(STATUSES) as StatusId[]
export const DONE_STATUSES: readonly StatusId[] = ['platinum', 'completed']
export const isStatusId = (v: unknown): v is StatusId => typeof v === 'string' && v in STATUSES

export interface Template {
  name: string
  icon: string
  description: string
  title: string
  /** Fixed slots (e.g. A–Z). Lists without slots are free-form. */
  slots?: readonly string[]
  /** Whether the list can get the extra 0–9 slot. */
  numberSlot?: boolean
  /** Shows rank numbers instead of plain positions. */
  ranked?: boolean
  defaultStatus: StatusId
  poster: Partial<PosterOptions>
}

export const TEMPLATES: Record<TemplateId, Template> = {
  az: {
    name: 'A–Z Challenge',
    icon: '🔤',
    description: 'One game for every letter of the alphabet. Can you platinum them all?',
    title: 'A–Z Platinum Challenge',
    slots: LETTERS,
    numberSlot: true,
    defaultStatus: 'planned',
    poster: { showTitles: false, dimUnfinished: true },
  },
  year: {
    name: 'Year in Review',
    icon: '📅',
    description: 'Every game you played or finished in a year.',
    title: `My ${YEAR} in Games`,
    defaultStatus: 'completed',
    poster: {},
  },
  proud: {
    name: 'Hall of Fame',
    icon: '🏆',
    description: 'The platinums you are most proud of, ranked.',
    title: 'Platinums I’m Most Proud Of',
    ranked: true,
    defaultStatus: 'platinum',
    poster: {},
  },
  backlog: {
    name: 'Backlog Challenge',
    icon: '📚',
    description: 'The games you plan to tackle next. Tick them off as you go.',
    title: `${YEAR + 1} Backlog Challenge`,
    defaultStatus: 'planned',
    poster: { dimUnfinished: true },
  },
  custom: {
    name: 'Custom List',
    icon: '✏️',
    description: 'Start from scratch: favourites, a franchise, a theme…',
    title: 'My Game List',
    defaultStatus: 'completed',
    poster: {},
  },
}

export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[]
export const isTemplateId = (v: unknown): v is TemplateId => typeof v === 'string' && v in TEMPLATES
export const templateOf = (list: Pick<GameList, 'template'>): Template => TEMPLATES[list.template] ?? TEMPLATES.custom

export const DEFAULT_POSTER: PosterOptions = {
  size: 'portrait',
  theme: 'midnight',
  tile: 'portrait',
  showTitles: true,
  showStats: true,
  showBadges: true,
  dimUnfinished: false,
}

export function createEntry(props: Partial<Entry> = {}): Entry {
  return { id: uid(), slot: null, title: '', platform: 'PS5', cover: '', status: 'completed', date: '', ...props }
}

export function createList(templateId: TemplateId = 'custom'): GameList {
  const t = TEMPLATES[templateId]
  const now = Date.now()
  return {
    id: uid(),
    template: templateId,
    title: t.title,
    subtitle: '',
    author: '',
    createdAt: now,
    updatedAt: now,
    entries: t.slots ? t.slots.map((slot) => createEntry({ slot, status: t.defaultStatus })) : [],
    poster: { ...DEFAULT_POSTER, ...t.poster },
  }
}

export const hasNumberSlot = (list: GameList): boolean => list.entries.some((e) => e.slot === NUMBER_SLOT)

/** Whether a title fits its slot: starts with the letter, or with a digit for the 0–9 slot. */
export function slotMatches(slot: string, title: string): boolean {
  const first = title.trim().replace(/^[^\p{L}\p{N}]+/u, '').charAt(0).toUpperCase()
  return slot === NUMBER_SLOT ? /\d/.test(first) : first === slot
}

/** Warning shown under a slot entry whose title does not fit its slot; empty when fine. */
export function slotWarning(entry: Entry, template: Template): string {
  if (!template.slots || !entry.slot || !entry.title.trim() || slotMatches(entry.slot, entry.title)) return ''
  return entry.slot === NUMBER_SLOT ? "Doesn't start with a number" : `Doesn't start with “${entry.slot}”`
}

export const isFinished = (entry: Entry): boolean => !!entry.title.trim() && DONE_STATUSES.includes(entry.status)
