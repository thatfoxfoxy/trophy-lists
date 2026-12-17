import { useEffect, useEffectEvent, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { searchGames, type GameSearchResult } from '../lib/rawg'
import type { Entry } from '../lib/types'
import { loadImage } from '../poster/assets'
import { Modal } from './Modal'

interface CoverDialogProps {
  entry: Entry | null
  rawgKey: string
  onApply: (src: string, title?: string) => void
  onFile: (file: File) => void
  onClose: () => void
  onOpenSettings: () => void
}

export function CoverDialog({ entry, ...rest }: CoverDialogProps) {
  const name = entry ? entry.title || (entry.slot ? `letter ${entry.slot}` : 'this game') : ''
  return (
    <Modal open={!!entry} wide title={`Cover for ${name}`} onClose={rest.onClose}>
      {entry && <CoverDialogBody entry={entry} {...rest} />}
    </Modal>
  )
}

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; results: GameSearchResult[] }
  | { status: 'error'; message: string }

function CoverDialogBody({ entry, rawgKey, onApply, onFile, onOpenSettings }: Omit<CoverDialogProps, 'entry' | 'onClose'> & { entry: Entry }) {
  const [query, setQuery] = useState(entry.title)
  // Search for the game's title straight away when the dialog opens.
  const autoSearch = !!rawgKey && !!entry.title.trim()
  const [search, setSearch] = useState<SearchState>(autoSearch ? { status: 'loading' } : { status: 'idle' })
  const [url, setUrl] = useState(entry.cover.startsWith('data:') ? '' : entry.cover)
  const [urlError, setUrlError] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const abort = useRef<AbortController>(null)

  /** Fetches results; the caller sets the loading state first. */
  const fetchResults = async (q: string) => {
    abort.current?.abort()
    abort.current = new AbortController()
    try {
      setSearch({ status: 'done', results: await searchGames(q.trim(), rawgKey, abort.current.signal) })
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setSearch({ status: 'error', message: (err as Error).message })
    }
  }
  const startAutoSearch = useEffectEvent(() => {
    if (autoSearch) void fetchResults(entry.title)
  })

  useEffect(() => {
    startAutoSearch()
    return () => abort.current?.abort()
  }, [])

  const submitSearch = (e: FormEvent) => {
    e.preventDefault()
    if (!query.trim() || !rawgKey) return
    setSearch({ status: 'loading' })
    void fetchResults(query)
  }

  const submitUrl = async (e: FormEvent) => {
    e.preventDefault()
    setUrlError('')
    if (await loadImage(url.trim())) onApply(url.trim())
    else setUrlError('This image could not be loaded, or its website does not allow using it in posters. Download it and upload it instead.')
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  return (
    <>
      <section className="dialog-section">
        <h3>Search</h3>
        <form className="inline-form" onSubmit={submitSearch}>
          <input type="search" value={query} disabled={!rawgKey} placeholder="Search a game title…" onChange={(e) => setQuery(e.target.value)} />
          <button className="btn" disabled={!rawgKey}>
            Search
          </button>
        </form>
        {!rawgKey && (
          <p className="hint">
            Add a free RAWG API key in{' '}
            <button type="button" className="link" onClick={onOpenSettings}>
              Settings
            </button>{' '}
            to search game covers.
          </p>
        )}
        {search.status === 'loading' && <p className="hint">Searching…</p>}
        {search.status === 'error' && <p className="hint error">{search.message}</p>}
        {search.status === 'done' && search.results.length === 0 && <p className="hint">No results. Try a shorter title.</p>}
        {search.status === 'done' && search.results.length > 0 && (
          <div className="results">
            {search.results.map((game) => (
              <button key={game.image} type="button" className="result" onClick={() => onApply(game.image, game.name)}>
                <img src={game.image} alt="" loading="lazy" />
                <span>
                  {game.name} {game.year && <small>{game.year}</small>}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="dialog-section">
        <h3>Image URL</h3>
        <form className="inline-form" onSubmit={submitUrl}>
          <input
            type="url"
            required
            value={url}
            placeholder="https://… (e.g. a PSNProfiles game image)"
            onChange={(e) => setUrl(e.target.value)}
          />
          <button className="btn">Use image</button>
        </form>
        {urlError && <p className="hint error">{urlError}</p>}
      </section>

      <section className="dialog-section">
        <h3>Upload</h3>
        <label
          className={`dropzone ${dragging ? 'drag' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onFile(file)
              e.target.value = ''
            }}
          />
          <span>
            Drop an image here or <u>browse</u>
          </span>
        </label>
      </section>

      {entry.cover && (
        <div className="dialog-foot">
          <button type="button" className="btn ghost danger" onClick={() => onApply('')}>
            Remove cover
          </button>
        </div>
      )}
    </>
  )
}
