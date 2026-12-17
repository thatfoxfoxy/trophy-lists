import { memo, useState, type DragEvent } from 'react'
import { NUMBER_SLOT, PLATFORMS, STATUSES, STATUS_IDS, slotWarning, type Template } from '../lib/templates'
import type { Entry } from '../lib/types'
import type { EntryFields } from '../state/reducer'

interface EntryRowProps {
  entry: Entry
  index: number
  isLast: boolean
  template: Template
  autoFocus: boolean
  onChange: (entryId: string, patch: EntryFields) => void
  onOpenCover: (entryId: string) => void
  onCoverFile: (entryId: string, file: File) => void
  onMove: (entryId: string, offset: -1 | 1) => void
  onRemove: (entryId: string) => void
  onClear: (entryId: string) => void
}

function placeholderFor(entry: Entry, template: Template): string {
  if (!template.slots) return 'Game title'
  return entry.slot === NUMBER_SLOT ? 'A game starting with a number…' : `A game starting with ${entry.slot}…`
}

export const EntryRow = memo(function EntryRow(props: EntryRowProps) {
  const { entry, index, isLast, template, autoFocus, onChange, onOpenCover, onCoverFile, onMove, onRemove, onClear } = props
  const [dragging, setDragging] = useState(false)
  const label = template.slots ? (entry.slot ?? '') : template.ranked ? `#${index + 1}` : String(index + 1)
  const warning = slotWarning(entry, template)

  const onDragOver = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    setDragging(true)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onCoverFile(entry.id, file)
  }

  return (
    <li className="entry" data-status={entry.status}>
      <span className={`slot ${template.slots ? 'letter' : ''} ${label.length > 2 && template.slots ? 'long' : ''}`}>{label}</span>
      <button
        type="button"
        className={`cover-btn ${dragging ? 'drag' : ''}`}
        title="Set cover (or drop an image here)"
        onClick={() => onOpenCover(entry.id)}
        onDragOver={onDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {entry.cover ? <img src={entry.cover} alt="" loading="lazy" /> : <span>+ Cover</span>}
      </button>
      <div className="entry-fields">
        <input
          className="title-input"
          value={entry.title}
          placeholder={placeholderFor(entry, template)}
          maxLength={120}
          aria-label="Game title"
          autoFocus={autoFocus}
          onChange={(e) => onChange(entry.id, { title: e.target.value })}
        />
        <div className="entry-row">
          <select aria-label="Status" value={entry.status} onChange={(e) => onChange(entry.id, { status: e.target.value as Entry['status'] })}>
            {STATUS_IDS.map((id) => (
              <option key={id} value={id}>
                {STATUSES[id].label}
              </option>
            ))}
          </select>
          <select aria-label="Platform" value={entry.platform} onChange={(e) => onChange(entry.id, { platform: e.target.value })}>
            {/* Keep an imported platform that is not in our list selectable. */}
            {[...new Set([...PLATFORMS, entry.platform])].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Date"
            title="Date earned / finished"
            value={entry.date}
            onChange={(e) => onChange(entry.id, { date: e.target.value })}
          />
        </div>
        {warning && <p className="warn">{warning}</p>}
      </div>
      <div className="entry-actions">
        {template.slots ? (
          <button type="button" className="icon-btn" title="Clear" aria-label="Clear" onClick={() => onClear(entry.id)}>
            ⌫
          </button>
        ) : (
          <>
            <button type="button" className="icon-btn" title="Move up" aria-label="Move up" disabled={index === 0} onClick={() => onMove(entry.id, -1)}>
              ↑
            </button>
            <button type="button" className="icon-btn" title="Move down" aria-label="Move down" disabled={isLast} onClick={() => onMove(entry.id, 1)}>
              ↓
            </button>
            <button type="button" className="icon-btn danger" title="Remove" aria-label="Remove" onClick={() => onRemove(entry.id)}>
              ✕
            </button>
          </>
        )}
      </div>
    </li>
  )
})
