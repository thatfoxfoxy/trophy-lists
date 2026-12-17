import type { GameList } from './types'

// Share links carry the whole list, compressed, in the URL hash, so no server is needed.
// Format: one prefix character ("z" = deflate-raw, "j" = plain JSON) + base64url data.

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function transform(bytes: Uint8Array<ArrayBuffer>, stream: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> {
  const piped = new Blob([bytes]).stream().pipeThrough(stream as TransformStream<Uint8Array, Uint8Array>)
  return new Uint8Array(await new Response(piped).arrayBuffer())
}

export async function encodeShare(list: GameList): Promise<string> {
  const data = {
    template: list.template,
    title: list.title,
    subtitle: list.subtitle,
    author: list.author,
    poster: list.poster,
    // Uploaded images are far too big for a URL, so only linked covers travel along.
    entries: list.entries.map(({ slot, title, platform, cover, status, date }) => ({
      slot,
      title,
      platform,
      status,
      date,
      cover: cover.startsWith('data:') ? '' : cover,
    })),
  }
  const bytes = new TextEncoder().encode(JSON.stringify(data))
  if (typeof CompressionStream === 'function') return 'z' + toBase64Url(await transform(bytes, new CompressionStream('deflate-raw')))
  return 'j' + toBase64Url(bytes)
}

export async function decodeShare(code: string): Promise<unknown> {
  let bytes = fromBase64Url(code.slice(1))
  if (code[0] === 'z') bytes = await transform(bytes, new DecompressionStream('deflate-raw'))
  else if (code[0] !== 'j') throw new Error('Unknown share format')
  return JSON.parse(new TextDecoder().decode(bytes))
}

const HASH_PREFIX = '#share='

export async function shareUrl(list: GameList, location: Pick<Location, 'origin' | 'pathname'>): Promise<string> {
  return `${location.origin}${location.pathname}${HASH_PREFIX}${await encodeShare(list)}`
}

/** The share code in a URL hash, or null. */
export function shareCodeFromHash(hash: string): string | null {
  return hash.startsWith(HASH_PREFIX) && hash.length > HASH_PREFIX.length ? hash.slice(HASH_PREFIX.length) : null
}
