const KEY = 'trophy-lists:v1';

export function uid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function loadState() {
  let state;
  try {
    state = JSON.parse(localStorage.getItem(KEY));
  } catch {
    state = null;
  }
  if (!state || typeof state !== 'object') state = {};
  if (!Array.isArray(state.lists)) state.lists = [];
  if (!state.settings || typeof state.settings !== 'object') state.settings = {};
  if (!state.lists.some((l) => l.id === state.activeId)) state.activeId = state.lists[0]?.id ?? null;
  return state;
}

/** Returns false when the browser refused to save (usually: storage quota exceeded). */
export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
