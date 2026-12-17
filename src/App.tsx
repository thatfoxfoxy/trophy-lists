import { useState } from 'react'
import { CoverDialog } from './components/CoverDialog'
import { Header } from './components/Header'
import { ImportDialog } from './components/ImportDialog'
import { ListEditor } from './components/ListEditor'
import { Modal } from './components/Modal'
import { PosterPanel } from './components/PosterPanel'
import { SettingsDialog } from './components/SettingsDialog'
import { Sidebar } from './components/Sidebar'
import { TemplatePicker } from './components/TemplatePicker'
import { Welcome } from './components/Welcome'
import { createBackup } from './domain/import'
import type { GameList, Settings, TemplateId } from './domain/types'
import { useToast } from './hooks/toast'
import { useCoverActions } from './hooks/useCoverActions'
import { useShareLinkImport } from './hooks/useShareLinkImport'
import { downloadJson } from './services/files'
import { useActiveList, useAppCommands, useAppState } from './state/store'

type DialogName = 'template' | 'import' | 'settings'

const BACKUP_FILE_NAME = 'trophy-lists-backup'

/** The page layout, and which dialog is open. All data changes go through the store's commands. */
export function App() {
  const toast = useToast()
  const { lists, settings } = useAppState()
  const list = useActiveList()
  const commands = useAppCommands()
  const [dialog, setDialog] = useState<DialogName | null>(null)
  // Separate from `dialog`, because Settings can open on top of the cover dialog.
  const [coverEntryId, setCoverEntryId] = useState<string | null>(null)
  const closeDialog = () => setDialog(null)
  useShareLinkImport()

  const createList = (templateId: TemplateId) => {
    commands.createList(templateId)
    closeDialog()
  }

  const importLists = (data: unknown) => {
    const imported = commands.importLists(data)
    closeDialog()
    toast(`Imported ${imported.length === 1 ? `“${imported[0].title}”` : `${imported.length} lists`}`)
  }

  const saveSettings = (patch: Settings) => {
    commands.updateSettings(patch)
    closeDialog()
    toast('Settings saved')
  }

  return (
    <>
      <Header onNewList={() => setDialog('template')} onImport={() => setDialog('import')} onSettings={() => setDialog('settings')} />

      <div className="layout">
        <Sidebar />
        <main>
          {list ? (
            <div className="workspace">
              <ListEditor list={list} onOpenCover={setCoverEntryId} />
              <PosterPanel list={list} />
            </div>
          ) : (
            <Welcome onCreate={createList} onImport={() => setDialog('import')} />
          )}
        </main>
      </div>

      <Modal open={dialog === 'template'} wide title="Start a new list" onClose={closeDialog}>
        <TemplatePicker onPick={createList} />
      </Modal>

      <ImportDialog open={dialog === 'import'} onClose={closeDialog} onImport={importLists} />

      <SettingsDialog
        open={dialog === 'settings'}
        settings={settings}
        onClose={closeDialog}
        onSave={saveSettings}
        onExportAll={() => downloadJson(createBackup(lists), BACKUP_FILE_NAME)}
        onImport={() => setDialog('import')}
      />

      {list && (
        <ListCoverDialog
          list={list}
          entryId={coverEntryId}
          rawgKey={settings.rawgKey ?? ''}
          onClose={() => setCoverEntryId(null)}
          onOpenSettings={() => setDialog('settings')}
        />
      )}
    </>
  )
}

interface ListCoverDialogProps {
  list: GameList
  entryId: string | null
  rawgKey: string
  onClose: () => void
  onOpenSettings: () => void
}

/** The cover dialog for one entry of `list`; it closes once a cover is set. */
function ListCoverDialog({ list, entryId, rawgKey, onClose, onOpenSettings }: ListCoverDialogProps) {
  const { setCover, setCoverFromFile } = useCoverActions(list.id)
  const entry = list.entries.find((e) => e.id === entryId) ?? null

  return (
    <CoverDialog
      entry={entry}
      rawgKey={rawgKey}
      onApply={(cover, suggestedTitle) => {
        if (!entry) return
        setCover(entry.id, cover, suggestedTitle)
        onClose()
      }}
      onFile={async (file) => {
        if (entry && (await setCoverFromFile(entry.id, file))) onClose()
      }}
      onClose={onClose}
      onOpenSettings={onOpenSettings}
    />
  )
}
