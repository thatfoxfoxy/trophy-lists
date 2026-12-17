import { useEffect, useEffectEvent, useReducer } from 'react'
import { loadState, saveState } from '../lib/storage'
import { reducer } from './reducer'

/** App state, loaded from and saved to localStorage. `onSaveError` runs when the browser refuses to save. */
export function useAppState(onSaveError: () => void) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)
  const reportSaveError = useEffectEvent(onSaveError)

  useEffect(() => {
    if (!saveState(state)) reportSaveError()
  }, [state])

  return [state, dispatch] as const
}
