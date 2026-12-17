import { describe, expect, it } from 'vitest'
import { normalizeList } from '../domain/import'
import { addEntry, createList, newEntryFor, updateEntry } from '../domain/list'
import { testCreation } from '../domain/testing'
import { decodeShare, encodeShare, shareCodeFromHash, shareUrl } from './share'

describe('share links', () => {
  it('round-trips a list through a compressed code', async () => {
    let list = { ...createList('az', testCreation()), title: 'Ünïcode & emoji 🏆' }
    list = updateEntry(list, list.entries[0].id, { title: 'Astro Bot', cover: 'https://example.com/a.png' })

    const code = await encodeShare(list)
    expect(code[0]).toBe('z')
    expect(code).toMatch(/^[\w-]+$/) // URL-safe

    const copy = normalizeList(await decodeShare(code), testCreation())
    expect(copy.title).toBe(list.title)
    expect(copy.entries[0]).toMatchObject({ title: 'Astro Bot', cover: 'https://example.com/a.png' })
  })

  it('leaves out uploaded covers', async () => {
    const list = createList('custom', testCreation())
    const withUpload = addEntry(list, { ...newEntryFor(list, 'x'), title: 'Mine', cover: 'data:image/jpeg;base64,AAAA' })
    const decoded = (await decodeShare(await encodeShare(withUpload))) as { entries: { cover: string }[] }
    expect(decoded.entries[0].cover).toBe('')
  })

  it('builds and reads share URLs', async () => {
    const url = await shareUrl(createList('year', testCreation()), { origin: 'https://example.github.io', pathname: '/trophy-lists/' })
    const hash = url.slice(url.indexOf('#'))
    expect(url.startsWith('https://example.github.io/trophy-lists/#share=')).toBe(true)
    expect(shareCodeFromHash(hash)).toBe(hash.slice('#share='.length))
    expect(shareCodeFromHash('#other')).toBeNull()
  })

  it('rejects unknown formats', async () => {
    await expect(decodeShare('qabc')).rejects.toThrow('Unknown share format')
  })
})
