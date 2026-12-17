import { describe, expect, it } from 'vitest'
import { NUMBER_SLOT, createList } from '../lib/templates'
import type { AppState } from '../lib/types'
import { actions, reducer } from './reducer'

const stateWith = (...lists: AppState['lists']): AppState => ({ lists, activeId: lists[0]?.id ?? null, settings: {} })

describe('reducer', () => {
  it('adds lists and selects the first new one', () => {
    const a = createList('year')
    const b = createList('proud')
    const state = reducer(stateWith(a), { type: 'addLists', lists: [b] })
    expect(state.lists).toHaveLength(2)
    expect(state.activeId).toBe(b.id)
  })

  it('selects another list after deleting the active one', () => {
    const a = createList('year')
    const b = createList('proud')
    const state = reducer(stateWith(a, b), { type: 'deleteList', id: a.id })
    expect(state.lists).toEqual([b])
    expect(state.activeId).toBe(b.id)
  })

  it('updates an entry without touching other lists', () => {
    const a = createList('az')
    const b = createList('az')
    const state = reducer(stateWith(a, b), { type: 'updateEntry', listId: a.id, entryId: a.entries[0].id, patch: { title: 'Astro Bot' } })
    expect(state.lists[0].entries[0].title).toBe('Astro Bot')
    expect(state.lists[1]).toBe(b)
  })

  it('moves entries and ignores moves past the ends', () => {
    let list = createList('custom')
    let state = stateWith(list)
    for (const title of ['one', 'two', 'three']) {
      state = reducer(state, actions.addEntry(state.lists[0]))
      const last = state.lists[0].entries.at(-1)!
      state = reducer(state, { type: 'updateEntry', listId: list.id, entryId: last.id, patch: { title } })
    }
    list = state.lists[0]
    state = reducer(state, { type: 'moveEntry', listId: list.id, entryId: list.entries[2].id, offset: -1 })
    expect(state.lists[0].entries.map((e) => e.title)).toEqual(['one', 'three', 'two'])
    const unchanged = reducer(state, { type: 'moveEntry', listId: list.id, entryId: state.lists[0].entries[0].id, offset: -1 })
    expect(unchanged.lists[0].entries.map((e) => e.title)).toEqual(['one', 'three', 'two'])
  })

  it('adds the 0–9 slot at the end and removes it again', () => {
    const list = createList('az')
    let state = reducer(stateWith(list), actions.setNumberSlot(list, true))
    expect(state.lists[0].entries).toHaveLength(27)
    expect(state.lists[0].entries.at(-1)!.slot).toBe(NUMBER_SLOT)

    state = reducer(state, actions.setNumberSlot(state.lists[0], false))
    expect(state.lists[0].entries).toHaveLength(26)
  })

  it('clears a slot back to the template default', () => {
    const list = createList('az')
    const entryId = list.entries[0].id
    let state = reducer(stateWith(list), { type: 'updateEntry', listId: list.id, entryId, patch: { title: 'Astro Bot', status: 'platinum', cover: 'https://x/y.png' } })
    state = reducer(state, { type: 'clearEntry', listId: list.id, entryId })
    expect(state.lists[0].entries[0]).toMatchObject({ slot: 'A', title: '', cover: '', status: 'planned' })
  })
})
