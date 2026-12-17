import type { AppState } from './types'

// Same key as the original no-build version, so existing lists keep working.
const KEY = 'trophy-lists:v1'

export function loadState(): AppState {
  let stored: Partial<AppState> | null = null
  try {
    stored = JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    stored = null
  }
  const lists = Array.isArray(stored?.lists) ? stored.lists : []
  const settings = stored?.settings && typeof stored.settings === 'object' ? stored.settings : {}
  const activeId = lists.some((l) => l.id === stored?.activeId) ? stored!.activeId! : (lists[0]?.id ?? null)
  return { lists, settings, activeId }
}

/** Returns false when the browser refused to save, usually because storage is full. */
export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
