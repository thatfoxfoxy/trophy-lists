import { useCallback, useState, type Dispatch } from 'react'
import { NUMBER_SLOT, hasNumberSlot, templateOf } from '../lib/templates'
import type { GameList } from '../lib/types'
import { actions, type Action, type EntryFields, type ListFields } from '../state/reducer'
import { EntryRow } from './EntryRow'

const CURRENT_YEAR = new Date().getFullYear()

interface ListEditorProps {
  list: GameList
  dispatch: Dispatch<Action>
  onOpenCover: (entryId: string) => void
  onCoverFile: (entryId: string, file: File) => void
  onDuplicate: () => void
}

export function ListEditor({ list, dispatch, onOpenCover, onCoverFile, onDuplicate }: ListEditorProps) {
  const t = templateOf(list)
  const listId = list.id
  const [focusEntryId, setFocusEntryId] = useState<string | null>(null)
  const filled = list.entries.filter((e) => e.title.trim()).length

  const setField = (patch: ListFields) => dispatch({ type: 'updateList', id: listId, patch })

  // Stable callbacks, so unchanged rows can skip re-rendering while typing.
  const onChange = useCallback(
    (entryId: string, patch: EntryFields) => dispatch({ type: 'updateEntry', listId, entryId, patch }),
    [dispatch, listId],
  )
  const onMove = useCallback(
    (entryId: string, offset: -1 | 1) => dispatch({ type: 'moveEntry', listId, entryId, offset }),
    [dispatch, listId],
  )
  const onRemove = useCallback((entryId: string) => dispatch({ type: 'removeEntry', listId, entryId }), [dispatch, listId])
  const onClear = useCallback((entryId: string) => dispatch({ type: 'clearEntry', listId, entryId }), [dispatch, listId])

  const addEntry = () => {
    const action = actions.addEntry(list)
    if (action.type === 'addEntry') setFocusEntryId(action.entry.id)
    dispatch(action)
  }

  const toggleNumberSlot = (enabled: boolean) => {
    const existing = list.entries.find((e) => e.slot === NUMBER_SLOT)
    const inUse = existing && (existing.title.trim() || existing.cover)
    if (!enabled && inUse && !confirm(`Remove “${existing.title.trim() || 'the 0–9 game'}” from this list?`)) return
    dispatch(actions.setNumberSlot(list, enabled))
  }

  const deleteList = () => {
    if (confirm(`Delete “${list.title}”? This cannot be undone.`)) dispatch({ type: 'deleteList', id: listId })
  }

  return (
    <section className="panel editor">
      <div className="panel-head">
        <span className="tag">
          {t.icon} {t.name}
        </span>
        <div className="button-row">
          <button type="button" className="btn ghost small" onClick={onDuplicate}>
            Duplicate
          </button>
          <button type="button" className="btn ghost small danger" onClick={deleteList}>
            Delete
          </button>
        </div>
      </div>

      <div className="meta-fields">
        <label className="field wide">
          <span>Title</span>
          <input value={list.title} maxLength={120} onChange={(e) => setField({ title: e.target.value })} />
        </label>
        <label className="field">
          <span>Subtitle</span>
          <input
            value={list.subtitle}
            maxLength={160}
            placeholder={`e.g. Started January ${CURRENT_YEAR}`}
            onChange={(e) => setField({ subtitle: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Your name / PSN ID</span>
          <input value={list.author} maxLength={60} placeholder="Shown on the poster" onChange={(e) => setField({ author: e.target.value })} />
        </label>
      </div>

      <div className="entries-head">
        <h2>
          Games <span className="count">{t.slots ? `${filled}/${list.entries.length}` : list.entries.length}</span>
        </h2>
        {t.slots ? (
          t.numberSlot && (
            <label className="check" title="Adds one extra game whose title starts with a number">
              <input type="checkbox" checked={hasNumberSlot(list)} onChange={(e) => toggleNumberSlot(e.target.checked)} /> Add a 0–9 game
            </label>
          )
        ) : (
          <button type="button" className="btn small" onClick={addEntry}>
            + Add game
          </button>
        )}
      </div>

      <ol className="entries">
        {list.entries.length === 0 && <li className="entries-empty">No games yet. Add your first one!</li>}
        {list.entries.map((entry, i) => (
          <EntryRow
            key={entry.id}
            entry={entry}
            index={i}
            isLast={i === list.entries.length - 1}
            template={t}
            autoFocus={entry.id === focusEntryId}
            onChange={onChange}
            onOpenCover={onOpenCover}
            onCoverFile={onCoverFile}
            onMove={onMove}
            onRemove={onRemove}
            onClear={onClear}
          />
        ))}
      </ol>

      {!t.slots && (
        <button type="button" className="btn ghost add-bottom" onClick={addEntry}>
          + Add game
        </button>
      )}
    </section>
  )
}
