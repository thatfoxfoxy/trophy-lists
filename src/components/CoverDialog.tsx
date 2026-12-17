import { useState, type FormEvent } from 'react'
import { isUploadedCover } from '../domain/entry'
import type { Entry } from '../domain/types'
import { useFileDrop } from '../hooks/useFileDrop'
import { useGameSearch } from '../hooks/useGameSearch'
import { loadImage } from '../services/images'
import { classNames } from '../utils/class-names'
import { FileInput } from './FileInput'
import { Modal } from './Modal'

interface CoverDialogProps {
  entry: Entry | null
  rawgKey: string
  /** `suggestedTitle` comes with search results and fills in an empty title. */
  onApply: (cover: string, suggestedTitle?: string) => void
  onFile: (file: File) => void
  onClose: () => void
  onOpenSettings: () => void
}

type CoverDialogBodyProps = Omit<CoverDialogProps, 'entry' | 'onClose'> & { entry: Entry }

function dialogTitle(entry: Entry): string {
  const name = entry.title || (entry.slot ? `letter ${entry.slot}` : 'this game')
  return `Cover for ${name}`
}

export function CoverDialog({ entry, onClose, ...rest }: CoverDialogProps) {
  return (
    <Modal open={!!entry} wide title={entry ? dialogTitle(entry) : ''} onClose={onClose}>
      {entry && <CoverDialogBody entry={entry} {...rest} />}
    </Modal>
  )
}

function CoverDialogBody({ entry, rawgKey, onApply, onFile, onOpenSettings }: CoverDialogBodyProps) {
  return (
    <>
      <CoverSearch initialQuery={entry.title} rawgKey={rawgKey} onApply={onApply} onOpenSettings={onOpenSettings} />
      <CoverUrlForm initialUrl={isUploadedCover(entry.cover) ? '' : entry.cover} onApply={onApply} />
      <CoverUpload onFile={onFile} />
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

interface CoverSearchProps {
  initialQuery: string
  rawgKey: string
  onApply: CoverDialogProps['onApply']
  onOpenSettings: () => void
}

function CoverSearch({ initialQuery, rawgKey, onApply, onOpenSettings }: CoverSearchProps) {
  const [query, setQuery] = useState(initialQuery)
  const { state, search, isAvailable } = useGameSearch(rawgKey, initialQuery)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    search(query)
  }

  return (
    <section className="dialog-section">
      <h3>Search</h3>
      <form className="inline-form" onSubmit={submit}>
        <input type="search" value={query} disabled={!isAvailable} placeholder="Search a game title…" onChange={(event) => setQuery(event.target.value)} />
        <button className="btn" disabled={!isAvailable}>
          Search
        </button>
      </form>
      {!isAvailable && (
        <p className="hint">
          Add a free RAWG API key in{' '}
          <button type="button" className="link" onClick={onOpenSettings}>
            Settings
          </button>{' '}
          to search game covers.
        </p>
      )}
      {state.status === 'loading' && <p className="hint">Searching…</p>}
      {state.status === 'error' && <p className="hint error">{state.message}</p>}
      {state.status === 'done' && state.results.length === 0 && <p className="hint">No results. Try a shorter title.</p>}
      {state.status === 'done' && state.results.length > 0 && (
        <div className="results">
          {state.results.map((game) => (
            <button key={game.image} type="button" className="result" onClick={() => onApply(game.image, game.name)}>
              {/* crossOrigin matches the poster's request, so Chrome does not reuse a cached copy without CORS headers. */}
              <img src={game.image} alt="" loading="lazy" crossOrigin="anonymous" />
              <span>
                {game.name} {game.year && <small>{game.year}</small>}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

function CoverUrlForm({ initialUrl, onApply }: { initialUrl: string; onApply: (cover: string) => void }) {
  const [url, setUrl] = useState(initialUrl)
  const [error, setError] = useState('')

  /** Only accept images the poster can actually use (loaded, and allowed by CORS). */
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    const cover = url.trim()
    if (await loadImage(cover)) onApply(cover)
    else setError('This image could not be loaded, or its website does not allow using it in posters. Download it and upload it instead.')
  }

  return (
    <section className="dialog-section">
      <h3>Image URL</h3>
      <form className="inline-form" onSubmit={submit}>
        <input type="url" required value={url} placeholder="https://… (e.g. a PSNProfiles game image)" onChange={(event) => setUrl(event.target.value)} />
        <button className="btn">Use image</button>
      </form>
      {error && <p className="hint error">{error}</p>}
    </section>
  )
}

function CoverUpload({ onFile }: { onFile: (file: File) => void }) {
  const { isDragging, dropZoneProps } = useFileDrop(onFile)

  return (
    <section className="dialog-section">
      <h3>Upload</h3>
      <label className={classNames('dropzone', isDragging && 'drag')} {...dropZoneProps}>
        <FileInput accept="image/*" onFile={onFile} />
        <span>
          Drop an image here or <u>browse</u>
        </span>
      </label>
    </section>
  )
}
