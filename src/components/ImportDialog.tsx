import { useRef, useState, type FormEvent } from 'react'
import { Modal } from './Modal'
import { useToast } from './toast-context'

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
  const [busy, setBusy] = useState(false)

  const importFrom = async (load: () => Promise<unknown>) => {
    setBusy(true)
    try {
      onImport(await load())
    } catch (err) {
      toast(`Could not import: ${(err as Error).message}`, 'error')
    } finally {
      setBusy(false)
    }
  }

  const submitUrl = (e: FormEvent) => {
    e.preventDefault()
    void importFrom(async () => {
      const res = await fetch(url.trim())
      if (!res.ok) throw new Error(`the server answered ${res.status}`)
      return res.json()
    })
  }

  return (
    <>
      <p className="hint">
        Import a Trophy Lists backup, or a <strong>PSNP+ gamelist</strong> JSON export. You can also paste a link to a JSON file, such as a{' '}
        <code>raw.githubusercontent.com</code> URL.
      </p>
      <section className="dialog-section">
        <h3>From file</h3>
        <button type="button" className="btn" disabled={busy} onClick={() => fileInput.current?.click()}>
          Choose JSON file…
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void importFrom(async () => JSON.parse(await file.text()))
          }}
        />
      </section>
      <section className="dialog-section">
        <h3>From URL</h3>
        <form className="inline-form" onSubmit={submitUrl}>
          <input type="url" required value={url} placeholder="https://raw.githubusercontent.com/…/list.json" onChange={(e) => setUrl(e.target.value)} />
          <button className="btn" disabled={busy}>
            Import
          </button>
        </form>
      </section>
    </>
  )
}
