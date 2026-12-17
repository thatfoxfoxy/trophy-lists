import * as List from '../domain/list'
import type { AppState, GameList } from '../domain/types'
import type { Action, ListEdit } from './actions'

/** Applies one edit by delegating to the pure list functions in the domain layer. */
function applyEdit(list: GameList, edit: ListEdit): GameList {
  switch (edit.kind) {
    case 'updateDetails':
      return List.updateDetails(list, edit.patch)
    case 'updatePoster':
      return List.updatePosterOptions(list, edit.patch)
    case 'addEntry':
      return List.addEntry(list, List.newEntryFor(list, edit.entryId))
    case 'updateEntry':
      return List.updateEntry(list, edit.entryId, edit.patch)
    case 'setCover':
      return List.setCover(list, edit.entryId, edit.cover, edit.suggestedTitle)
    case 'clearEntry':
      return List.clearEntry(list, edit.entryId)
    case 'removeEntry':
      return List.removeEntry(list, edit.entryId)
    case 'moveEntry':
      return List.moveEntry(list, edit.entryId, edit.offset)
    case 'setNumberSlot':
      return List.setNumberSlot(list, edit.entryId)
  }
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'addLists':
      if (!action.lists.length) return state
      return { ...state, lists: [...state.lists, ...action.lists], activeId: action.lists[0].id }

    case 'selectList':
      return { ...state, activeId: action.listId }

    case 'deleteList': {
      const remaining = state.lists.filter((list) => list.id !== action.listId)
      const activeId = state.activeId === action.listId ? (remaining[0]?.id ?? null) : state.activeId
      return { ...state, lists: remaining, activeId }
    }

    case 'editList':
      return {
        ...state,
        lists: state.lists.map((list) => (list.id === action.listId ? List.touch(applyEdit(list, action.edit), action.at) : list)),
      }

    case 'updateSettings':
      return { ...state, settings: { ...state.settings, ...action.patch } }
  }
}
