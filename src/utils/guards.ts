export type JsonObject = Record<string, unknown>

export function isRecord(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Builds a type guard for the keys of a registry such as `STATUSES`.
 * Uses own keys only, so inherited names like "constructor" are rejected.
 */
export function isKeyOf<T extends object>(registry: T) {
  return (value: unknown): value is Extract<keyof T, string> => typeof value === 'string' && Object.hasOwn(registry, value)
}

/** Typed `Object.keys` for registries whose keys are a known union. */
export function keysOf<T extends object>(registry: T): Extract<keyof T, string>[] {
  return Object.keys(registry) as Extract<keyof T, string>[]
}
