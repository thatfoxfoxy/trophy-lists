import { describe, expect, it } from 'vitest'
import { createList } from '../domain/list'
import { testCreation } from '../domain/testing'
import type { AppState, GameList } from '../domain/types'
import { reducer } from './reducer'

const creation = testCreation()
const stateWith = (...lists: GameList[]): AppState => ({ lists, activeId: lists[0]?.id ?? null, settings: {} })

describe('reducer', () => {
  it('adds lists and selects the first new one', () => {
    const [a, b] = [createList('year', creation), createList('proud', creation)]
    const state = reducer(stateWith(a), { type: 'addLists', lists: [b] })
    expect(state.lists).toEqual([a, b])
    expect(state.activeId).toBe(b.id)
  })

  it('selects another list after deleting the active one', () => {
    const [a, b] = [createList('year', creation), createList('proud', creation)]
    const state = reducer(stateWith(a, b), { type: 'deleteList', listId: a.id })
    expect(state.lists).toEqual([b])
    expect(state.activeId).toBe(b.id)
  })

  it('applies a list edit, stamps the time and leaves other lists alone', () => {
    const [a, b] = [createList('az', creation), createList('az', creation)]
    const state = reducer(stateWith(a, b), {
      type: 'editList',
      listId: a.id,
      at: 123,
      edit: { kind: 'updateEntry', entryId: a.entries[0].id, patch: { title: 'Astro Bot' } },
    })
    expect(state.lists[0].entries[0].title).toBe('Astro Bot')
    expect(state.lists[0].updatedAt).toBe(123)
    expect(state.lists[1]).toBe(b)
  })

  it('creates new entries with the id given in the action', () => {
    const list = createList('custom', creation)
    const state = reducer(stateWith(list), { type: 'editList', listId: list.id, at: 1, edit: { kind: 'addEntry', entryId: 'new' } })
    expect(state.lists[0].entries).toMatchObject([{ id: 'new', status: 'completed' }])
  })

  it('merges settings', () => {
    const state = reducer(stateWith(), { type: 'updateSettings', patch: { rawgKey: 'abc' } })
    expect(state.settings).toEqual({ rawgKey: 'abc' })
  })
})
