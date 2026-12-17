import { isSizeId, isThemeId, isTileShapeId } from '../poster/options'
import { createEntry, createList, isStatusId, isTemplateId } from './templates'
import type { GameList, PosterOptions } from './types'

type Json = Record<string, unknown>

const isObject = (v: unknown): v is Json => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, fallback = '', max = 200): string => (typeof v === 'string' ? v.slice(0, max) : fallback)
const safeCover = (v: unknown): string => (typeof v === 'string' && /^(https?:\/\/|data:image\/)/i.test(v) ? v : '')
const MAX_ENTRIES = 200

/**
 * Turns untrusted JSON (an export, a share link or a PSNP+ gamelist) into a valid list with fresh ids.
 * Throws when the data is not a list.
 */
export function normalizeList(raw: unknown): GameList {
  if (isPsnpGamelist(raw)) return fromPsnpGamelist(raw)
  if (!isObject(raw) || !Array.isArray(raw.entries)) throw new Error('This file is not a game list')

  const base = createList(isTemplateId(raw.template) ? raw.template : 'custom')
  return {
    ...base,
    title: str(raw.title, base.title, 120),
    subtitle: str(raw.subtitle, '', 160),
    author: str(raw.author, '', 60),
    poster: normalizePoster(raw.poster, base.poster),
    entries: raw.entries.slice(0, MAX_ENTRIES).map((value) => {
      const e = isObject(value) ? value : {}
      return createEntry({
        slot: typeof e.slot === 'string' ? e.slot.slice(0, 3) : null,
        title: str(e.title, '', 120),
        platform: str(e.platform, 'PS5', 20),
        cover: safeCover(e.cover),
        status: isStatusId(e.status) ? e.status : 'completed',
        date: typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : '',
      })
    }),
  }
}

function normalizePoster(raw: unknown, fallback: PosterOptions): PosterOptions {
  if (!isObject(raw)) return fallback
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)
  return {
    size: isSizeId(raw.size) ? raw.size : fallback.size,
    theme: isThemeId(raw.theme) ? raw.theme : fallback.theme,
    tile: isTileShapeId(raw.tile) ? raw.tile : fallback.tile,
    showTitles: bool(raw.showTitles, fallback.showTitles),
    showStats: bool(raw.showStats, fallback.showStats),
    showBadges: bool(raw.showBadges, fallback.showBadges),
    dimUnfinished: bool(raw.dimUnfinished, fallback.dimUnfinished),
  }
}

/** Accepts a single list, a backup ({ lists: [...] }) or a PSNP+ gamelist. */
export function parseImport(data: unknown): GameList[] {
  const raws = isObject(data) && Array.isArray(data.lists) ? data.lists : [data]
  const lists = raws.map(normalizeList)
  if (!lists.length) throw new Error('No lists found')
  return lists
}

// --- PSNP+ gamelists (https://psnprofiles.com with the PSNP+ extension) ---

const PSNP_PLATFORMS: Record<string, string> = { ps5: 'PS5', ps4: 'PS4', ps3: 'PS3', psvita: 'PS Vita', psvr: 'PS VR', pc: 'PC' }

export function isPsnpGamelist(raw: unknown): raw is Json & { games: unknown[] } {
  return isObject(raw) && Array.isArray(raw.games) && !Array.isArray(raw.entries)
}

function fromPsnpGamelist(raw: Json & { games: unknown[] }): GameList {
  const list = createList('backlog')
  list.title = str(raw.note || raw.name, 'Imported gamelist', 120)
  list.entries = raw.games.slice(0, MAX_ENTRIES).map((value) => {
    const g = isObject(value) ? value : {}
    const platforms = isObject(g.platforms) ? g.platforms : {}
    const key = Object.keys(PSNP_PLATFORMS).find((k) => platforms[k])
    return createEntry({
      title: str(g.title, '', 120),
      cover: safeCover(g.image),
      platform: key ? PSNP_PLATFORMS[key] : 'Other',
      status: 'planned',
    })
  })
  return list
}
