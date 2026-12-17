import { isKeyOf, keysOf } from '../utils/guards'
import type { GameList, PosterOptions, StatusId, TemplateId } from './types'

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']

/** Optional extra A–Z slot for a game whose title starts with a digit. Always kept last. */
export const NUMBER_SLOT = '0-9'

export interface Template {
  name: string
  icon: string
  description: string
  /** Title for a new list, given the current year. */
  defaultTitle: (year: number) => string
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
    defaultTitle: () => 'A–Z Platinum Challenge',
    slots: LETTERS,
    numberSlot: true,
    defaultStatus: 'planned',
    poster: { showTitles: false, dimUnfinished: true },
  },
  year: {
    name: 'Year in Review',
    icon: '📅',
    description: 'Every game you played or finished in a year.',
    defaultTitle: (year) => `My ${year} in Games`,
    defaultStatus: 'completed',
    poster: {},
  },
  proud: {
    name: 'Hall of Fame',
    icon: '🏆',
    description: 'The platinums you are most proud of, ranked.',
    defaultTitle: () => 'Platinums I’m Most Proud Of',
    ranked: true,
    defaultStatus: 'platinum',
    poster: {},
  },
  backlog: {
    name: 'Backlog Challenge',
    icon: '📚',
    description: 'The games you plan to tackle next. Tick them off as you go.',
    defaultTitle: (year) => `${year + 1} Backlog Challenge`,
    defaultStatus: 'planned',
    poster: { dimUnfinished: true },
  },
  custom: {
    name: 'Custom List',
    icon: '✏️',
    description: 'Start from scratch: favourites, a franchise, a theme…',
    defaultTitle: () => 'My Game List',
    defaultStatus: 'completed',
    poster: {},
  },
}

export const TEMPLATE_IDS = keysOf(TEMPLATES)
export const isTemplateId = isKeyOf(TEMPLATES)

export function templateOf(list: Pick<GameList, 'template'>): Template {
  return isTemplateId(list.template) ? TEMPLATES[list.template] : TEMPLATES.custom
}

export function isSlotTemplate(template: Template): template is Template & { slots: readonly string[] } {
  return !!template.slots
}
