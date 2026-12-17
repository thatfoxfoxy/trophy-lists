import { createContext, useContext, useMemo, type Dispatch } from 'react'
import { parseImport } from '../domain/import'
import { createList, duplicateList } from '../domain/list'
import type { AppState, EntryPatch, GameList, ListDetails, PosterOptions, Settings, TemplateId } from '../domain/types'
import { creation, newId } from '../services/id'
import type { Action, ListEdit } from './actions'

export interface Store {
  state: AppState
  dispatch: Dispatch<Action>
}

export const StoreContext = createContext<Store | null>(null)

function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside <StoreProvider>')
  return store
}

export const useAppState = (): AppState => useStore().state

export function useActiveList(): GameList | null {
  const { lists, activeId } = useAppState()
  return lists.find((list) => list.id === activeId) ?? null
}

/**
 * Facade over the reducer for app-wide changes. Components call these named commands
 * and never build actions themselves. The returned object is stable between renders.
 */
export function useAppCommands() {
  const { dispatch } = useStore()
  return useMemo(() => {
    const addLists = (lists: GameList[]) => dispatch({ type: 'addLists', lists })
    return {
      addLists,
      createList: (templateId: TemplateId) => addLists([createList(templateId, creation())]),
      duplicateList: (list: GameList) => addLists([duplicateList(list, creation())]),
      /** Validates and adds imported data; throws when it holds no lists. Returns what was added. */
      importLists: (data: unknown): GameList[] => {
        const imported = parseImport(data, creation())
        addLists(imported)
        return imported
      },
      selectList: (listId: string) => dispatch({ type: 'selectList', listId }),
      deleteList: (listId: string) => dispatch({ type: 'deleteList', listId }),
      updateSettings: (patch: Partial<Settings>) => dispatch({ type: 'updateSettings', patch }),
    }
  }, [dispatch])
}

export type AppCommands = ReturnType<typeof useAppCommands>

/** Facade over the reducer for changes to one list. Stable for as long as `listId` is. */
export function useListCommands(listId: string) {
  const { dispatch } = useStore()
  return useMemo(() => {
    const edit = (change: ListEdit) => dispatch({ type: 'editList', listId, edit: change, at: Date.now() })
    return {
      updateDetails: (patch: Partial<ListDetails>) => edit({ kind: 'updateDetails', patch }),
      updatePoster: (patch: Partial<PosterOptions>) => edit({ kind: 'updatePoster', patch }),
      /** Adds an empty entry and returns its id. */
      addEntry: (): string => {
        const entryId = newId()
        edit({ kind: 'addEntry', entryId })
        return entryId
      },
      updateEntry: (entryId: string, patch: EntryPatch) => edit({ kind: 'updateEntry', entryId, patch }),
      setCover: (entryId: string, cover: string, suggestedTitle?: string) =>
        edit({ kind: 'setCover', entryId, cover, suggestedTitle }),
      clearEntry: (entryId: string) => edit({ kind: 'clearEntry', entryId }),
      removeEntry: (entryId: string) => edit({ kind: 'removeEntry', entryId }),
      moveEntry: (entryId: string, offset: -1 | 1) => edit({ kind: 'moveEntry', entryId, offset }),
      setNumberSlot: (enabled: boolean) => edit({ kind: 'setNumberSlot', entryId: enabled ? newId() : null }),
    }
  }, [dispatch, listId])
}

export type ListCommands = ReturnType<typeof useListCommands>
