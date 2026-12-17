import type { Creation } from '../domain/types'

export function newId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Real ids and the current time, for domain functions that create things. */
export function creation(): Creation {
  return { newId, now: Date.now() }
}
