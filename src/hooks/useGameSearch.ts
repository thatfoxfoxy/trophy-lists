import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { searchGames, type GameSearchResult } from '../services/rawg'
import { errorMessage, isAbortError } from '../utils/errors'

export type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; results: GameSearchResult[] }
  | { status: 'error'; message: string }

/** The finished search as a state, or null when it was cancelled. */
async function searchResult(query: string, apiKey: string, signal: AbortSignal): Promise<SearchState | null> {
  try {
    return { status: 'done', results: await searchGames(query.trim(), apiKey, signal) }
  } catch (error) {
    return isAbortError(error) ? null : { status: 'error', message: errorMessage(error) }
  }
}

/**
 * Cover search through RAWG. With an API key and an `initialQuery`, it searches straight away.
 * A new search cancels the previous one, and unmounting cancels any search in flight.
 */
export function useGameSearch(apiKey: string, initialQuery: string) {
  const searchOnOpen = !!apiKey && !!initialQuery.trim()
  const [state, setState] = useState<SearchState>(searchOnOpen ? { status: 'loading' } : { status: 'idle' })
  const pending = useRef<AbortController>(null)

  /** Starts a search, cancelling the one before. The caller sets the loading state first. */
  const startSearch = (query: string) => {
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    void searchResult(query, apiKey, controller.signal).then((result) => {
      if (result) setState(result)
    })
  }

  const runInitialSearch = useEffectEvent(() => {
    if (searchOnOpen) startSearch(initialQuery)
  })

  useEffect(() => {
    runInitialSearch()
    return () => pending.current?.abort()
  }, [])

  const search = (query: string) => {
    if (!query.trim() || !apiKey) return
    setState({ status: 'loading' })
    startSearch(query)
  }

  return { state, search, isAvailable: !!apiKey }
}
