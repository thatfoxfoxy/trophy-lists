import { useState } from 'react'
import { TEXT_LIMITS } from '../domain/limits'
import { numberSlotEntry, numberSlotInUse, hasNumberSlot, progressOf } from '../domain/list'
import { isSlotTemplate, templateOf } from '../domain/templates'
import type { GameList } from '../domain/types'
import { useCoverActions } from '../hooks/useCoverActions'
import { askConfirmation } from '../services/browser'
import { useAppCommands, useListCommands, type ListCommands } from '../state/store'
import { EntryRow } from './EntryRow'

const CURRENT_YEAR = new Date().getFullYear()

interface ListEditorProps {
  list: GameList
  onOpenCover: (entryId: string) => void
}

export function ListEditor({ list, onOpenCover }: ListEditorProps) {
  const template = templateOf(list)
  const commands = useListCommands(list.id)
  const { setCoverFromFile } = useCoverActions(list.id)
  const [focusEntryId, setFocusEntryId] = useState<string | null>(null)
  const addEntry = () => setFocusEntryId(commands.addEntry())

  return (
    <section className="panel editor">
      <EditorHead list={list} />
      <ListDetailsFields list={list} commands={commands} />

      <div className="entries-head">
        <h2>
          Games <span className="count">{entryCount(list)}</span>
        </h2>
        {isSlotTemplate(template) ? (
          template.numberSlot && <NumberSlotToggle list={list} commands={commands} />
        ) : (
          <button type="button" className="btn small" onClick={addEntry}>
            + Add game
          </button>
        )}
      </div>

      <ol className="entries">
        {list.entries.length === 0 && <li className="entries-empty">No games yet. Add your first one!</li>}
        {list.entries.map((entry, index) => (
          <EntryRow
            key={entry.id}
            entry={entry}
            index={index}
            isLast={index === list.entries.length - 1}
            template={template}
            autoFocus={entry.id === focusEntryId}
            commands={commands}
            onOpenCover={onOpenCover}
            onCoverFile={setCoverFromFile}
          />
        ))}
      </ol>

      {!isSlotTemplate(template) && (
        <button type="button" className="btn ghost add-bottom" onClick={addEntry}>
          + Add game
        </button>
      )}
    </section>
  )
}

/** "6/27" for slot lists; the number of games for free lists. */
function entryCount(list: GameList): string {
  const { filled, total } = progressOf(list.entries)
  return isSlotTemplate(templateOf(list)) ? `${filled}/${total}` : String(total)
}

function EditorHead({ list }: { list: GameList }) {
  const template = templateOf(list)
  const { duplicateList, deleteList } = useAppCommands()
  const confirmDelete = () => {
    if (askConfirmation(`Delete “${list.title}”? This cannot be undone.`)) deleteList(list.id)
  }

  return (
    <div className="panel-head">
      <span className="tag">
        {template.icon} {template.name}
      </span>
      <div className="button-row">
        <button type="button" className="btn ghost small" onClick={() => duplicateList(list)}>
          Duplicate
        </button>
        <button type="button" className="btn ghost small danger" onClick={confirmDelete}>
          Delete
        </button>
      </div>
    </div>
  )
}

function ListDetailsFields({ list, commands }: { list: GameList; commands: ListCommands }) {
  return (
    <div className="meta-fields">
      <label className="field wide">
        <span>Title</span>
        <input value={list.title} maxLength={TEXT_LIMITS.title} onChange={(event) => commands.updateDetails({ title: event.target.value })} />
      </label>
      <label className="field">
        <span>Subtitle</span>
        <input
          value={list.subtitle}
          maxLength={TEXT_LIMITS.subtitle}
          placeholder={`e.g. Started January ${CURRENT_YEAR}`}
          onChange={(event) => commands.updateDetails({ subtitle: event.target.value })}
        />
      </label>
      <label className="field">
        <span>Your name / PSN ID</span>
        <input
          value={list.author}
          maxLength={TEXT_LIMITS.author}
          placeholder="Shown on the poster"
          onChange={(event) => commands.updateDetails({ author: event.target.value })}
        />
      </label>
    </div>
  )
}

function NumberSlotToggle({ list, commands }: { list: GameList; commands: ListCommands }) {
  const toggle = (enabled: boolean) => {
    if (!enabled && numberSlotInUse(list)) {
      const title = numberSlotEntry(list)?.title.trim() || 'the 0–9 game'
      if (!askConfirmation(`Remove “${title}” from this list?`)) return
    }
    commands.setNumberSlot(enabled)
  }

  return (
    <label className="check" title="Adds one extra game whose title starts with a number">
      <input type="checkbox" checked={hasNumberSlot(list)} onChange={(event) => toggle(event.target.checked)} /> Add a 0–9 game
    </label>
  )
}
