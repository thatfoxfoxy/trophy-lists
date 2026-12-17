import { describe, expect, it } from 'vitest'
import { normalizeList, parseImport } from './normalize'
import { createList } from './templates'

describe('normalizeList', () => {
  it('keeps valid fields and gives every list and entry a fresh id', () => {
    const original = createList('az')
    original.title = 'My challenge'
    original.entries[0] = { ...original.entries[0], title: 'Astro Bot', status: 'platinum', date: '2026-03-01' }
    const copy = normalizeList(JSON.parse(JSON.stringify(original)))
    expect(copy.title).toBe('My challenge')
    expect(copy.template).toBe('az')
    expect(copy.entries[0]).toMatchObject({ slot: 'A', title: 'Astro Bot', status: 'platinum', date: '2026-03-01' })
    expect(copy.id).not.toBe(original.id)
    expect(copy.entries[0].id).not.toBe(original.entries[0].id)
  })

  it('repairs or drops invalid values', () => {
    const list = normalizeList({
      template: 'nope',
      title: 42,
      poster: { size: 'huge', theme: 'paper', showTitles: 'yes' },
      entries: [{ title: 'X', status: 'won', date: 'yesterday', cover: 'javascript:alert(1)' }, null],
    })
    expect(list.template).toBe('custom')
    expect(list.title).toBe('My Game List')
    expect(list.poster).toMatchObject({ size: 'portrait', theme: 'paper', showTitles: true })
    expect(list.entries[0]).toMatchObject({ status: 'completed', date: '', cover: '' })
    expect(list.entries).toHaveLength(2)
  })

  it('keeps the 0–9 slot', () => {
    const list = normalizeList({ template: 'az', entries: [{ slot: '0-9', title: '1000xRESIST' }] })
    expect(list.entries[0].slot).toBe('0-9')
  })

  it('rejects data that is not a list', () => {
    expect(() => normalizeList({ hello: 'world' })).toThrow('not a game list')
    expect(() => normalizeList('text')).toThrow()
  })
})

describe('PSNP+ gamelists', () => {
  const gamelist = {
    name: 'WTP',
    note: 'Want to play',
    games: [
      {
        title: 'Wolfenstein: The New Order',
        image: 'https://img.psnprofiles.com/game/l/2605/cover.png',
        platforms: { ps5: false, ps4: true },
      },
    ],
  }

  it('imports games as planned entries with cover and platform', () => {
    const [list] = parseImport(gamelist)
    expect(list.title).toBe('Want to play')
    expect(list.template).toBe('backlog')
    expect(list.entries[0]).toMatchObject({
      title: 'Wolfenstein: The New Order',
      platform: 'PS4',
      status: 'planned',
      cover: 'https://img.psnprofiles.com/game/l/2605/cover.png',
    })
  })
})

describe('parseImport', () => {
  it('accepts a backup with several lists', () => {
    const lists = parseImport({ app: 'trophy-lists', version: 1, lists: [createList('year'), createList('proud')] })
    expect(lists.map((l) => l.template)).toEqual(['year', 'proud'])
  })
})
