import { useRef, useState, type FormEvent } from 'react'
import { useToast } from '../hooks/toast'
import { fetchJson, readJsonFile } from '../services/files'
import { errorMessage } from '../utils/errors'
import { FileInput } from './FileInput'
import { Modal } from './Modal'

interface ImportDialogProps {
  open: boolean
  onClose: () => void
  /** Imports parsed JSON; throws when it is not a list. */
  onImport: (data: unknown) => void
}

export function ImportDialog({ open, onClose, onImport }: ImportDialogProps) {
  return (
    <Modal open={open} title="Import a list" onClose={onClose}>
      <ImportDialogBody onImport={onImport} />
    </Modal>
  )
}

function ImportDialogBody({ onImport }: Pick<ImportDialogProps, 'onImport'>) {
  const toast = useToast()
  const fileInput = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const importFrom = async (load: () => Promise<unknown>) => {
    setIsBusy(true)
    try {
      onImport(await load())
    } catch (error) {
      toast(`Could not import: ${errorMessage(error)}`, 'error')
    } finally {
      setIsBusy(false)
    }
  }

  const submitUrl = (event: FormEvent) => {
    event.preventDefault()
    void importFrom(() => fetchJson(url.trim()))
  }

  return (
    <>
      <p className="hint">
        Import a Trophy Lists backup, or a <strong>PSNP+ gamelist</strong> JSON export. You can also paste a link to a JSON file, such as a{' '}
        <code>raw.githubusercontent.com</code> URL.
      </p>
      <section className="dialog-section">
        <h3>From file</h3>
        <button type="button" className="btn" disabled={isBusy} onClick={() => fileInput.current?.click()}>
          Choose JSON file…
        </button>
        <FileInput ref={fileInput} accept="application/json,.json" onFile={(file) => void importFrom(() => readJsonFile(file))} />
      </section>
      <section className="dialog-section">
        <h3>From URL</h3>
        <form className="inline-form" onSubmit={submitUrl}>
          <input type="url" required value={url} placeholder="https://raw.githubusercontent.com/…/list.json" onChange={(event) => setUrl(event.target.value)} />
          <button className="btn" disabled={isBusy}>
            Import
          </button>
        </form>
      </section>
    </>
  )
}
