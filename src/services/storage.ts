import { restoreState } from '../domain/import'
import type { AppState } from '../domain/types'
import { creation } from './id'

// Same key as the original no-build version, so existing lists keep working.
const STORAGE_KEY = 'trophy-lists:v1'

function readStored(): unknown {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
  } catch {
    return null
  }
}

export function loadState(): AppState {
  return restoreState(readStored(), creation())
}

/** Returns false when the browser refused to save, usually because storage is full. */
export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}
