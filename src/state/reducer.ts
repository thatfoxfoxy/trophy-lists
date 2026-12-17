import { NUMBER_SLOT, createEntry, templateOf } from '../lib/templates'
import type { AppState, Entry, GameList, PosterOptions, Settings } from '../lib/types'

export type ListFields = Partial<Pick<GameList, 'title' | 'subtitle' | 'author'>>
export type EntryFields = Partial<Omit<Entry, 'id' | 'slot'>>

export type Action =
  | { type: 'addLists'; lists: GameList[] }
  | { type: 'selectList'; id: string }
  | { type: 'deleteList'; id: string }
  | { type: 'updateList'; id: string; patch: ListFields }
  | { type: 'updatePoster'; id: string; patch: Partial<PosterOptions> }
  | { type: 'addEntry'; listId: string; entry: Entry }
  | { type: 'updateEntry'; listId: string; entryId: string; patch: EntryFields }
  | { type: 'removeEntry'; listId: string; entryId: string }
  | { type: 'clearEntry'; listId: string; entryId: string }
  | { type: 'moveEntry'; listId: string; entryId: string; offset: -1 | 1 }
  | { type: 'setNumberSlot'; listId: string; entry: Entry | null }
  | { type: 'updateSettings'; patch: Settings }

/** Action creators for actions that need fresh ids, keeping the reducer itself pure. */
export const actions = {
  addEntry: (list: GameList): Action => ({
    type: 'addEntry',
    listId: list.id,
    entry: createEntry({ status: templateOf(list).defaultStatus }),
  }),
  setNumberSlot: (list: GameList, enabled: boolean): Action => ({
    type: 'setNumberSlot',
    listId: list.id,
    entry: enabled ? createEntry({ slot: NUMBER_SLOT, status: templateOf(list).defaultStatus }) : null,
  }),
}

function editList(state: AppState, id: string, edit: (list: GameList) => GameList): AppState {
  return {
    ...state,
    lists: state.lists.map((list) => (list.id === id ? { ...edit(list), updatedAt: Date.now() } : list)),
  }
}

const editEntries = (state: AppState, listId: string, edit: (entries: Entry[], list: GameList) => Entry[]) =>
  editList(state, listId, (list) => ({ ...list, entries: edit(list.entries, list) }))

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'addLists':
      if (!action.lists.length) return state
      return { ...state, lists: [...state.lists, ...action.lists], activeId: action.lists[0].id }

    case 'selectList':
      return { ...state, activeId: action.id }

    case 'deleteList': {
      const lists = state.lists.filter((l) => l.id !== action.id)
      const activeId = state.activeId === action.id ? (lists[0]?.id ?? null) : state.activeId
      return { ...state, lists, activeId }
    }

    case 'updateList':
      return editList(state, action.id, (list) => ({ ...list, ...action.patch }))

    case 'updatePoster':
      return editList(state, action.id, (list) => ({ ...list, poster: { ...list.poster, ...action.patch } }))

    case 'addEntry':
      return editEntries(state, action.listId, (entries) => [...entries, action.entry])

    case 'updateEntry':
      return editEntries(state, action.listId, (entries) =>
        entries.map((e) => (e.id === action.entryId ? { ...e, ...action.patch } : e)),
      )

    case 'removeEntry':
      return editEntries(state, action.listId, (entries) => entries.filter((e) => e.id !== action.entryId))

    case 'clearEntry':
      return editEntries(state, action.listId, (entries, list) =>
        entries.map((e) =>
          e.id === action.entryId ? { ...e, title: '', cover: '', date: '', status: templateOf(list).defaultStatus } : e,
        ),
      )

    case 'moveEntry':
      return editEntries(state, action.listId, (entries) => {
        const i = entries.findIndex((e) => e.id === action.entryId)
        const j = i + action.offset
        if (i < 0 || j < 0 || j >= entries.length) return entries
        const next = [...entries]
        ;[next[i], next[j]] = [next[j], next[i]]
        return next
      })

    case 'setNumberSlot':
      return editEntries(state, action.listId, (entries) => {
        const rest = entries.filter((e) => e.slot !== NUMBER_SLOT)
        return action.entry ? [...rest, action.entry] : rest
      })

    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.patch } }
  }
}
