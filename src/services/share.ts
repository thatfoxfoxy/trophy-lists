// Share links carry the whole list, compressed, in the URL hash, so no server is needed.
// Format: one prefix character ("z" = deflate-raw, "j" = plain JSON) + base64url data.

import { isUploadedCover } from '../domain/entry'
import type { GameList } from '../domain/types'

const HASH_PREFIX = '#share='
const COMPRESSED = 'z'
const PLAIN = 'j'
const COMPRESSION_FORMAT = 'deflate-raw'
/** Bytes per String.fromCharCode call; larger spreads overflow the call stack. */
const CHUNK_SIZE = 0x8000

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> {
  const piped = new Blob([bytes]).stream().pipeThrough(stream as TransformStream<Uint8Array, Uint8Array>)
  return new Uint8Array(await new Response(piped).arrayBuffer())
}

/** The list data that travels in a link: no ids or timestamps, and no uploaded images (too big). */
function sharedData(list: GameList) {
  return {
    template: list.template,
    title: list.title,
    subtitle: list.subtitle,
    author: list.author,
    poster: list.poster,
    entries: list.entries.map(({ slot, title, platform, cover, status, date }) => ({
      slot,
      title,
      platform,
      status,
      date,
      cover: isUploadedCover(cover) ? '' : cover,
    })),
  }
}

export async function encodeShare(list: GameList): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(sharedData(list)))
  if (typeof CompressionStream !== 'function') return PLAIN + toBase64Url(bytes)
  return COMPRESSED + toBase64Url(await pipe(bytes, new CompressionStream(COMPRESSION_FORMAT)))
}

/** Decodes a share code into raw JSON. Validate the result with `normalizeList`. */
export async function decodeShare(code: string): Promise<unknown> {
  const format = code[0]
  let bytes = fromBase64Url(code.slice(1))
  if (format === COMPRESSED) bytes = await pipe(bytes, new DecompressionStream(COMPRESSION_FORMAT))
  else if (format !== PLAIN) throw new Error('Unknown share format')
  return JSON.parse(new TextDecoder().decode(bytes))
}

export async function shareUrl(list: GameList, location: Pick<Location, 'origin' | 'pathname'>): Promise<string> {
  return `${location.origin}${location.pathname}${HASH_PREFIX}${await encodeShare(list)}`
}

/** The share code in a URL hash, or null. */
export function shareCodeFromHash(hash: string): string | null {
  return hash.startsWith(HASH_PREFIX) && hash.length > HASH_PREFIX.length ? hash.slice(HASH_PREFIX.length) : null
}
