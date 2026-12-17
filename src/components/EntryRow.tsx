import { memo } from 'react'
import { PLATFORMS } from '../domain/entry'
import { positionLabel, slotWarning, titlePlaceholder } from '../domain/slots'
import { STATUSES, STATUS_IDS } from '../domain/statuses'
import { isSlotTemplate, type Template } from '../domain/templates'
import { TEXT_LIMITS } from '../domain/limits'
import type { Entry, EntryPatch, StatusId } from '../domain/types'
import { useFileDrop } from '../hooks/useFileDrop'
import type { ListCommands } from '../state/store'
import { classNames } from '../utils/class-names'

interface EntryRowProps {
  entry: Entry
  index: number
  isLast: boolean
  template: Template
  autoFocus: boolean
  /** Must be stable (it is, from `useListCommands`), so unchanged rows can skip re-rendering. */
  commands: ListCommands
  onOpenCover: (entryId: string) => void
  onCoverFile: (entryId: string, file: File) => void
}

export const EntryRow = memo(function EntryRow(props: EntryRowProps) {
  const { entry, index, isLast, template, autoFocus, commands, onOpenCover, onCoverFile } = props
  const { isDragging, dropZoneProps } = useFileDrop((file) => onCoverFile(entry.id, file))
  const isSlot = isSlotTemplate(template)
  const label = positionLabel(entry, index, template)
  const warning = slotWarning(entry, template)
  const update = (patch: EntryPatch) => commands.updateEntry(entry.id, patch)

  return (
    <li className="entry" data-status={entry.status}>
      <span className={classNames('slot', isSlot && 'letter', isSlot && label.length > 2 && 'long')}>{label}</span>
      <button
        type="button"
        className={classNames('cover-btn', isDragging && 'drag')}
        title="Set cover (or drop an image here)"
        onClick={() => onOpenCover(entry.id)}
        {...dropZoneProps}
      >
        {entry.cover ? <img src={entry.cover} alt="" loading="lazy" /> : <span>+ Cover</span>}
      </button>

      <div className="entry-fields">
        <input
          className="title-input"
          value={entry.title}
          placeholder={titlePlaceholder(entry, template)}
          maxLength={TEXT_LIMITS.entryTitle}
          aria-label="Game title"
          autoFocus={autoFocus}
          onChange={(event) => update({ title: event.target.value })}
        />
        <div className="entry-row">
          <StatusSelect value={entry.status} onChange={(status) => update({ status })} />
          <PlatformSelect value={entry.platform} onChange={(platform) => update({ platform })} />
          <input
            type="date"
            aria-label="Date"
            title="Date earned / finished"
            value={entry.date}
            onChange={(event) => update({ date: event.target.value })}
          />
        </div>
        {warning && <p className="warn">{warning}</p>}
      </div>

      <div className="entry-actions">
        {isSlot ? (
          <IconButton label="Clear" onClick={() => commands.clearEntry(entry.id)}>
            ⌫
          </IconButton>
        ) : (
          <>
            <IconButton label="Move up" disabled={index === 0} onClick={() => commands.moveEntry(entry.id, -1)}>
              ↑
            </IconButton>
            <IconButton label="Move down" disabled={isLast} onClick={() => commands.moveEntry(entry.id, 1)}>
              ↓
            </IconButton>
            <IconButton label="Remove" danger onClick={() => commands.removeEntry(entry.id)}>
              ✕
            </IconButton>
          </>
        )}
      </div>
    </li>
  )
})

function StatusSelect({ value, onChange }: { value: StatusId; onChange: (status: StatusId) => void }) {
  return (
    <select aria-label="Status" value={value} onChange={(event) => onChange(event.target.value as StatusId)}>
      {STATUS_IDS.map((id) => (
        <option key={id} value={id}>
          {STATUSES[id].label}
        </option>
      ))}
    </select>
  )
}

function PlatformSelect({ value, onChange }: { value: string; onChange: (platform: string) => void }) {
  // Keep an imported platform that is not in our list selectable.
  const platforms = [...new Set([...PLATFORMS, value])]
  return (
    <select aria-label="Platform" value={value} onChange={(event) => onChange(event.target.value)}>
      {platforms.map((platform) => (
        <option key={platform}>{platform}</option>
      ))}
    </select>
  )
}

interface IconButtonProps {
  label: string
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  children: string
}

function IconButton({ label, onClick, disabled, danger, children }: IconButtonProps) {
  return (
    <button type="button" className={classNames('icon-btn', danger && 'danger')} title={label} aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}
