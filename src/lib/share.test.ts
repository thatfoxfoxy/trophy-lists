import { describe, expect, it } from 'vitest'
import { normalizeList } from './normalize'
import { decodeShare, encodeShare, shareCodeFromHash, shareUrl } from './share'
import { createList } from './templates'

describe('share links', () => {
  it('round-trips a list through a compressed code', async () => {
    const list = createList('az')
    list.title = 'Ünïcode & emoji 🏆'
    list.entries[0] = { ...list.entries[0], title: 'Astro Bot', cover: 'https://example.com/a.png' }

    const code = await encodeShare(list)
    expect(code[0]).toBe('z')
    expect(code).toMatch(/^[\w-]+$/) // URL-safe

    const copy = normalizeList(await decodeShare(code))
    expect(copy.title).toBe(list.title)
    expect(copy.entries[0]).toMatchObject({ title: 'Astro Bot', cover: 'https://example.com/a.png' })
  })

  it('leaves out uploaded covers', async () => {
    const list = createList('custom')
    list.entries.push({ ...list.entries[0], id: 'x', slot: null, title: 'Mine', platform: 'PS5', status: 'completed', date: '', cover: 'data:image/jpeg;base64,AAAA' })
    const decoded = (await decodeShare(await encodeShare(list))) as { entries: { cover: string }[] }
    expect(decoded.entries[0].cover).toBe('')
  })

  it('builds and reads share URLs', async () => {
    const url = await shareUrl(createList('year'), { origin: 'https://example.github.io', pathname: '/trophy-lists/' })
    const hash = url.slice(url.indexOf('#'))
    expect(url.startsWith('https://example.github.io/trophy-lists/#share=')).toBe(true)
    expect(shareCodeFromHash(hash)).toBe(hash.slice('#share='.length))
    expect(shareCodeFromHash('#other')).toBeNull()
  })

  it('rejects unknown formats', async () => {
    await expect(decodeShare('qabc')).rejects.toThrow('Unknown share format')
  })
})
