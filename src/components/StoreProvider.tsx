import { useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { useToast } from '../hooks/toast'
import { loadState, saveState } from '../services/storage'
import { reducer } from '../state/reducer'
import { StoreContext } from '../state/store'

/** Holds the app state, loaded from and saved to the browser's storage. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const store = useMemo(() => ({ state, dispatch }), [state])

  useEffect(() => {
    if (!saveState(state)) {
      toast('Browser storage is full. Use searched or linked covers instead of uploads, or remove some covers.', 'error')
    }
  }, [state, toast])

  return <StoreContext value={store}>{children}</StoreContext>
}
