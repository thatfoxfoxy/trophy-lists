import { uid } from './storage.js';

const YEAR = new Date().getFullYear();
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** Optional extra A–Z slot for a game whose title starts with a digit. Always kept last. */
export const NUMBER_SLOT = '0-9';

export const PLATFORMS = ['PS5', 'PS4', 'PS3', 'PS Vita', 'PS VR', 'PC', 'Xbox', 'Switch', 'Mobile', 'Other'];

// `color` is used on dark surfaces, `ink` on light poster themes.
export const STATUSES = {
  platinum: { label: 'Platinum', one: 'Platinum', many: 'Platinums', short: 'PLATINUM', color: '#a6dcff', ink: '#1f6fae' },
  completed: { label: 'Completed', one: 'Completed', many: 'Completed', short: 'COMPLETED', color: '#f6c453', ink: '#a5670f' },
  playing: { label: 'In progress', one: 'In progress', many: 'In progress', short: 'PLAYING', color: '#6ee7a8', ink: '#23875a' },
  planned: { label: 'Planned', one: 'Planned', many: 'Planned', short: 'PLANNED', color: '#a3acbf', ink: '#5d6577' },
};

export const DONE_STATUSES = ['platinum', 'completed'];

export const TEMPLATES = {
  az: {
    name: 'A–Z Challenge',
    icon: '🔤',
    description: 'One game for every letter of the alphabet. Can you platinum them all?',
    title: 'A–Z Platinum Challenge',
    slots: LETTERS,
    numberSlot: true,
    defaultStatus: 'planned',
    poster: { tile: 'portrait', showTitles: false, dimUnfinished: true },
  },
  year: {
    name: 'Year in Review',
    icon: '📅',
    description: 'Every game you played or finished in a year.',
    title: `My ${YEAR} in Games`,
    defaultStatus: 'completed',
    poster: { tile: 'portrait', showTitles: true, dimUnfinished: false },
  },
  proud: {
    name: 'Hall of Fame',
    icon: '🏆',
    description: 'The platinums you are most proud of, ranked.',
    title: 'Platinums I’m Most Proud Of',
    ranked: true,
    defaultStatus: 'platinum',
    poster: { tile: 'portrait', showTitles: true, dimUnfinished: false },
  },
  backlog: {
    name: 'Backlog Challenge',
    icon: '📚',
    description: 'The games you plan to tackle next. Tick them off as you go.',
    title: `${YEAR + 1} Backlog Challenge`,
    defaultStatus: 'planned',
    poster: { tile: 'portrait', showTitles: true, dimUnfinished: true },
  },
  custom: {
    name: 'Custom List',
    icon: '✏️',
    description: 'Start from scratch: favourites, a franchise, a theme…',
    title: 'My Game List',
    defaultStatus: 'completed',
    poster: { tile: 'portrait', showTitles: true, dimUnfinished: false },
  },
};

export const templateOf = (list) => TEMPLATES[list?.template] || TEMPLATES.custom;

export const hasNumberSlot = (list) => list.entries.some((e) => e.slot === NUMBER_SLOT);

/** Text a slot's game title must start with, e.g. "A" or "0-9". */
export function slotMatches(slot, title) {
  const first = title.trim().replace(/^[^\p{L}\p{N}]+/u, '').charAt(0).toUpperCase();
  return slot === NUMBER_SLOT ? /\d/.test(first) : first === slot;
}

export function createEntry(props = {}) {
  return { id: uid(), slot: null, title: '', platform: 'PS5', cover: '', status: 'completed', date: '', ...props };
}

export function createList(templateId = 'custom') {
  const t = TEMPLATES[templateId] ? TEMPLATES[templateId] : TEMPLATES.custom;
  const now = Date.now();
  return {
    id: uid(),
    template: TEMPLATES[templateId] ? templateId : 'custom',
    title: t.title,
    subtitle: '',
    author: '',
    createdAt: now,
    updatedAt: now,
    entries: t.slots ? t.slots.map((slot) => createEntry({ slot, status: t.defaultStatus })) : [],
    poster: {
      size: 'portrait',
      theme: 'midnight',
      tile: 'portrait',
      showTitles: true,
      showStats: true,
      showBadges: true,
      dimUnfinished: false,
      ...t.poster,
    },
  };
}

const str = (v, fallback = '', max = 200) => (typeof v === 'string' ? v.slice(0, max) : fallback);
const safeCover = (v) => (typeof v === 'string' && /^(https?:\/\/|data:image\/)/i.test(v) ? v : '');

/** Turns untrusted JSON (an export, a share link, a PSNP+ gamelist) into a valid list with fresh ids. */
export function normalizeList(raw) {
  if (isPsnpGamelist(raw)) return fromPsnpGamelist(raw);
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.entries)) throw new Error('This file is not a game list');
  const base = createList(raw.template);
  const poster = { ...base.poster };
  if (raw.poster && typeof raw.poster === 'object') {
    for (const [k, v] of Object.entries(raw.poster)) {
      if (k in poster && typeof v === typeof poster[k]) poster[k] = v;
    }
  }
  return {
    ...base,
    title: str(raw.title, base.title, 120),
    subtitle: str(raw.subtitle, '', 160),
    author: str(raw.author, '', 60),
    poster,
    entries: raw.entries.slice(0, 200).map((e = {}) =>
      createEntry({
        slot: typeof e.slot === 'string' ? e.slot.slice(0, 3) : null,
        title: str(e.title, '', 120),
        platform: str(e.platform, 'PS5', 20),
        cover: safeCover(e.cover),
        status: STATUSES[e.status] ? e.status : 'completed',
        date: /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : '',
      }),
    ),
  };
}

// --- PSNP+ gamelist import (https://psnprofiles.com with the PSNP+ extension) ---

const PSNP_PLATFORMS = { ps5: 'PS5', ps4: 'PS4', ps3: 'PS3', psvita: 'PS Vita', psvr: 'PS VR', pc: 'PC' };

export function isPsnpGamelist(raw) {
  return !!raw && typeof raw === 'object' && Array.isArray(raw.games) && !Array.isArray(raw.entries);
}

function fromPsnpGamelist(raw) {
  const list = createList('backlog');
  list.title = str(raw.note || raw.name, 'Imported gamelist', 120);
  list.entries = raw.games.slice(0, 200).map((g = {}) => {
    const platformKey = Object.keys(PSNP_PLATFORMS).find((k) => g.platforms?.[k]);
    return createEntry({
      title: str(g.title, '', 120),
      cover: safeCover(g.image),
      platform: platformKey ? PSNP_PLATFORMS[platformKey] : 'Other',
      status: 'planned',
    });
  });
  return list;
}
