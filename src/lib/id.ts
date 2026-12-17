export function uid(): string {
  // randomUUID only exists in secure contexts (https or localhost), e.g. not on a LAN IP.
  if (typeof globalThis.crypto?.randomUUID === 'function') return crypto.randomUUID()
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}
