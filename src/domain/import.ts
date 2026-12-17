// Validation for all data that comes from outside the app: storage, imported files, share links.
// Everything is checked field by field, so a broken or malicious file can't break the app.

import { isRecord, type JsonObject } from '../utils/guards'
import { DEFAULT_PLATFORM, createEntry } from './entry'
import { MAX_ENTRIES, TEXT_LIMITS } from './limits'
import { createList } from './list'
import { isSizeId, isThemeId, isTileShapeId } from './poster-options'
import { isStatusId } from './statuses'
import { isTemplateId } from './templates'
import type { AppState, Creation, Entry, GameList, PosterOptions, Settings } from './types'

const BACKUP_APP = 'trophy-lists'
const BACKUP_VERSION = 1

export interface Backup {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  lists: GameList[]
}

export function createBackup(lists: GameList[]): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, lists }
}

// ---------- field readers ----------

const text = (value: unknown, maxLength: number, fallback = ''): string =>
  typeof value === 'string' ? value.slice(0, maxLength) : fallback

const flag = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback)

const timestamp = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback

/** Only web and inline images: blocks `javascript:` and other schemes. */
const safeCover = (value: unknown): string =>
  typeof value === 'string' && /^(https?:\/\/|data:image\/)/i.test(value) ? value : ''

const isoDate = (value: unknown): string => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '')

const ownId = (value: unknown, keep: boolean, newId: () => string): string =>
  keep && typeof value === 'string' && value ? value : newId()

// ---------- lists ----------

interface NormalizeOptions {
  /** Keep ids and timestamps (when restoring the app's own storage) instead of making new ones. */
  keepIdentity?: boolean
}

/**
 * Turns untrusted JSON (an export, a share link, stored data or a PSNP+ gamelist) into a valid list.
 * Throws when the data is not a list.
 */
export function normalizeList(raw: unknown, creation: Creation, { keepIdentity = false }: NormalizeOptions = {}): GameList {
  if (isPsnpGamelist(raw)) return fromPsnpGamelist(raw, creation)
  if (!isRecord(raw) || !Array.isArray(raw.entries)) throw new Error('This file is not a game list')

  const base = createList(isTemplateId(raw.template) ? raw.template : 'custom', creation)
  return {
    ...base,
    id: ownId(raw.id, keepIdentity, () => base.id),
    createdAt: keepIdentity ? timestamp(raw.createdAt, base.createdAt) : base.createdAt,
    updatedAt: keepIdentity ? timestamp(raw.updatedAt, base.updatedAt) : base.updatedAt,
    title: text(raw.title, TEXT_LIMITS.title, base.title),
    subtitle: text(raw.subtitle, TEXT_LIMITS.subtitle),
    author: text(raw.author, TEXT_LIMITS.author),
    poster: normalizePoster(raw.poster, base.poster),
    entries: raw.entries.slice(0, MAX_ENTRIES).map((value) => normalizeEntry(value, creation.newId, keepIdentity)),
  }
}

function normalizeEntry(value: unknown, newId: () => string, keepIdentity: boolean): Entry {
  const raw = isRecord(value) ? value : {}
  return createEntry(ownId(raw.id, keepIdentity, newId), {
    slot: typeof raw.slot === 'string' ? raw.slot.slice(0, TEXT_LIMITS.slot) : null,
    title: text(raw.title, TEXT_LIMITS.entryTitle),
    platform: text(raw.platform, TEXT_LIMITS.platform, DEFAULT_PLATFORM),
    cover: safeCover(raw.cover),
    status: isStatusId(raw.status) ? raw.status : 'completed',
    date: isoDate(raw.date),
  })
}

function normalizePoster(raw: unknown, fallback: PosterOptions): PosterOptions {
  if (!isRecord(raw)) return fallback
  return {
    size: isSizeId(raw.size) ? raw.size : fallback.size,
    theme: isThemeId(raw.theme) ? raw.theme : fallback.theme,
    tile: isTileShapeId(raw.tile) ? raw.tile : fallback.tile,
    showTitles: flag(raw.showTitles, fallback.showTitles),
    showStats: flag(raw.showStats, fallback.showStats),
    showBadges: flag(raw.showBadges, fallback.showBadges),
    dimUnfinished: flag(raw.dimUnfinished, fallback.dimUnfinished),
  }
}

/** Accepts a single list, a backup ({ lists: [...] }) or a PSNP+ gamelist. */
export function parseImport(data: unknown, creation: Creation): GameList[] {
  const raws = isRecord(data) && Array.isArray(data.lists) ? data.lists : [data]
  const lists = raws.map((raw) => normalizeList(raw, creation))
  if (!lists.length) throw new Error('No lists found')
  return lists
}

// ---------- the app's own stored state ----------

/** Rebuilds the app state from storage, dropping anything invalid instead of failing. */
export function restoreState(raw: unknown, creation: Creation): AppState {
  const stored = isRecord(raw) ? raw : {}
  const lists = (Array.isArray(stored.lists) ? stored.lists : []).flatMap((list) => {
    try {
      return [normalizeList(list, creation, { keepIdentity: true })]
    } catch {
      return []
    }
  })
  const activeId = lists.find((list) => list.id === stored.activeId)?.id ?? lists[0]?.id ?? null
  return { lists, activeId, settings: normalizeSettings(stored.settings) }
}

function normalizeSettings(raw: unknown): Settings {
  const settings = isRecord(raw) ? raw : {}
  return typeof settings.rawgKey === 'string' ? { rawgKey: settings.rawgKey } : {}
}

// ---------- PSNP+ gamelists (psnprofiles.com with the PSNP+ extension) ----------

const PSNP_PLATFORMS: Record<string, string> = { ps5: 'PS5', ps4: 'PS4', ps3: 'PS3', psvita: 'PS Vita', psvr: 'PS VR', pc: 'PC' }

type PsnpGamelist = JsonObject & { games: unknown[] }

export function isPsnpGamelist(raw: unknown): raw is PsnpGamelist {
  return isRecord(raw) && Array.isArray(raw.games) && !Array.isArray(raw.entries)
}

/** Adapter: a PSNP+ gamelist becomes a backlog list of planned games. */
function fromPsnpGamelist(raw: PsnpGamelist, creation: Creation): GameList {
  const list = createList('backlog', creation)
  return {
    ...list,
    title: text(raw.note || raw.name, TEXT_LIMITS.title, 'Imported gamelist'),
    entries: raw.games.slice(0, MAX_ENTRIES).map((value) => {
      const game = isRecord(value) ? value : {}
      const platforms = isRecord(game.platforms) ? game.platforms : {}
      const platformKey = Object.keys(PSNP_PLATFORMS).find((key) => platforms[key])
      return createEntry(creation.newId(), {
        title: text(game.title, TEXT_LIMITS.entryTitle),
        cover: safeCover(game.image),
        platform: platformKey ? PSNP_PLATFORMS[platformKey] : 'Other',
        status: 'planned',
      })
    }),
  }
}
