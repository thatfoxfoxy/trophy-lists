import { useState, type FormEvent } from 'react'
import type { Settings } from '../domain/types'
import { Modal } from './Modal'

interface SettingsDialogProps {
  open: boolean
  settings: Settings
  onClose: () => void
  onSave: (settings: Settings) => void
  onExportAll: () => void
  onImport: () => void
}

export function SettingsDialog({ open, onClose, ...rest }: SettingsDialogProps) {
  return (
    <Modal open={open} title="Settings" onClose={onClose}>
      <SettingsForm {...rest} />
    </Modal>
  )
}

function SettingsForm({ settings, onSave, onExportAll, onImport }: Omit<SettingsDialogProps, 'open' | 'onClose'>) {
  const [rawgKey, setRawgKey] = useState(settings.rawgKey ?? '')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSave({ rawgKey: rawgKey.trim() })
  }

  return (
    <form onSubmit={submit}>
      <label className="field">
        <span>
          RAWG API key <small>(optional, enables cover search)</small>
        </span>
        <input value={rawgKey} autoComplete="off" spellCheck={false} onChange={(event) => setRawgKey(event.target.value)} />
      </label>
      <p className="hint">
        Get a free key at{' '}
        <a href="https://rawg.io/apidocs" target="_blank" rel="noopener noreferrer">
          rawg.io/apidocs
        </a>
        . It is stored only in this browser.
      </p>

      <h3>Your data</h3>
      <p className="hint">Lists are saved in this browser. Export a backup to keep them safe or move them to another device.</p>
      <div className="button-row">
        <button type="button" className="btn ghost" onClick={onExportAll}>
          Export all lists
        </button>
        <button type="button" className="btn ghost" onClick={onImport}>
          Import
        </button>
      </div>

      <div className="dialog-foot">
        <button className="btn primary">Save</button>
      </div>
    </form>
  )
}
