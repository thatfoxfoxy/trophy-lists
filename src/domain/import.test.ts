import { describe, expect, it } from 'vitest'
import { createBackup, normalizeList, parseImport, restoreState } from './import'
import { createList, updateEntry } from './list'
import { testCreation } from './testing'

const roundTrip = <T>(value: T): unknown => JSON.parse(JSON.stringify(value))

describe('normalizeList', () => {
  it('keeps valid fields and gives every list and entry a fresh id', () => {
    let original = { ...createList('az', testCreation()), title: 'My challenge' }
    original = updateEntry(original, original.entries[0].id, { title: 'Astro Bot', status: 'platinum', date: '2026-03-01' })
    const copy = normalizeList(roundTrip(original), { newId: () => 'fresh', now: 1 })
    expect(copy).toMatchObject({ id: 'fresh', title: 'My challenge', template: 'az' })
    expect(copy.entries[0]).toMatchObject({ id: 'fresh', slot: 'A', title: 'Astro Bot', status: 'platinum', date: '2026-03-01' })
  })

  it('repairs or drops invalid values', () => {
    const list = normalizeList(
      {
        template: 'nope',
        title: 42,
        poster: { size: 'huge', theme: 'paper', showTitles: 'yes' },
        entries: [{ title: 'X', status: 'won', date: 'yesterday', cover: 'javascript:alert(1)' }, null],
      },
      testCreation(),
    )
    expect(list.template).toBe('custom')
    expect(list.title).toBe('My Game List')
    expect(list.poster).toMatchObject({ size: 'portrait', theme: 'paper', showTitles: true })
    expect(list.entries[0]).toMatchObject({ status: 'completed', date: '', cover: '' })
    expect(list.entries).toHaveLength(2)
  })

  it('rejects inherited object keys as ids', () => {
    const list = normalizeList({ template: 'toString', poster: { theme: 'constructor' }, entries: [{ status: '__proto__' }] }, testCreation())
    expect(list.template).toBe('custom')
    expect(list.poster.theme).toBe('midnight')
    expect(list.entries[0].status).toBe('completed')
  })

  it('keeps the 0–9 slot', () => {
    const list = normalizeList({ template: 'az', entries: [{ slot: '0-9', title: '1000xRESIST' }] }, testCreation())
    expect(list.entries[0].slot).toBe('0-9')
  })

  it('rejects data that is not a list', () => {
    expect(() => normalizeList({ hello: 'world' }, testCreation())).toThrow('not a game list')
    expect(() => normalizeList('text', testCreation())).toThrow()
  })
})

describe('PSNP+ gamelists', () => {
  it('imports games as planned entries with cover and platform', () => {
    const gamelist = {
      name: 'WTP',
      note: 'Want to play',
      games: [{ title: 'Wolfenstein: The New Order', image: 'https://img.psnprofiles.com/game/l/2605/cover.png', platforms: { ps5: false, ps4: true } }],
    }
    const [list] = parseImport(gamelist, testCreation())
    expect(list).toMatchObject({ title: 'Want to play', template: 'backlog' })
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
    const creation = testCreation()
    const backup = createBackup([createList('year', creation), createList('proud', creation)])
    expect(backup).toMatchObject({ app: 'trophy-lists', version: 1 })
    expect(parseImport(roundTrip(backup), creation).map((list) => list.template)).toEqual(['year', 'proud'])
  })
})

describe('restoreState', () => {
  it('keeps ids, timestamps and the active list', () => {
    const creation = testCreation()
    const lists = [createList('az', creation), createList('year', creation)]
    const restored = restoreState(roundTrip({ lists, activeId: lists[1].id, settings: { rawgKey: 'key' } }), testCreation())
    expect(restored.lists).toEqual(lists)
    expect(restored.activeId).toBe(lists[1].id)
    expect(restored.settings).toEqual({ rawgKey: 'key' })
  })

  it('drops broken lists and survives missing or corrupt data', () => {
    const restored = restoreState({ lists: [{ broken: true }, createList('year', testCreation())], activeId: 'gone' }, testCreation())
    expect(restored.lists).toHaveLength(1)
    expect(restored.activeId).toBe(restored.lists[0].id)
    expect(restoreState(null, testCreation())).toEqual({ lists: [], activeId: null, settings: {} })
  })
})
