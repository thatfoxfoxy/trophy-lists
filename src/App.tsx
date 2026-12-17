import { useCallback, useEffect, useState } from 'react'
import { CoverDialog } from './components/CoverDialog'
import { Header } from './components/Header'
import { ImportDialog } from './components/ImportDialog'
import { ListEditor } from './components/ListEditor'
import { Modal } from './components/Modal'
import { PosterPanel } from './components/PosterPanel'
import { SettingsDialog } from './components/SettingsDialog'
import { Sidebar } from './components/Sidebar'
import { TemplatePicker } from './components/TemplatePicker'
import { useToast } from './components/toast-context'
import { Welcome } from './components/Welcome'
import { downloadJson, imageFileToDataUrl } from './lib/files'
import { uid } from './lib/id'
import { normalizeList, parseImport } from './lib/normalize'
import { decodeShare, shareCodeFromHash } from './lib/share'
import { createList } from './lib/templates'
import type { GameList, TemplateId } from './lib/types'
import { useAppState } from './state/useAppState'

type DialogName = 'template' | 'import' | 'settings'

export default function App() {
  const toast = useToast()
  const [state, dispatch] = useAppState(() =>
    toast('Browser storage is full. Use searched or linked covers instead of uploads, or remove some covers.', 'error'),
  )
  const [dialog, setDialog] = useState<DialogName | null>(null)
  // Separate from `dialog`: Settings can open on top of the cover dialog.
  const [coverEntryId, setCoverEntryId] = useState<string | null>(null)

  const list = state.lists.find((l) => l.id === state.activeId) ?? null
  const coverEntry = (coverEntryId && list?.entries.find((e) => e.id === coverEntryId)) || null

  const addLists = useCallback((lists: GameList[]) => dispatch({ type: 'addLists', lists }), [dispatch])

  // Open lists shared through a "#share=…" link.
  useEffect(() => {
    const checkHash = async () => {
      const code = shareCodeFromHash(window.location.hash)
      if (!code) return
      // Clear the hash first, so a reload (or React's double effects in dev) doesn't ask twice.
      history.replaceState(null, '', window.location.pathname + window.location.search)
      try {
        const shared = normalizeList(await decodeShare(code))
        if (confirm(`Someone shared the list “${shared.title}” with you.\n\nAdd it to your lists?`)) {
          addLists([shared])
          toast('Shared list added')
        }
      } catch (err) {
        console.error(err)
        toast('This share link is invalid or incomplete.', 'error')
      }
    }
    void checkHash()
    window.addEventListener('hashchange', checkHash)
    return () => window.removeEventListener('hashchange', checkHash)
  }, [addLists, toast])

  const createFromTemplate = (id: TemplateId) => {
    addLists([createList(id)])
    setDialog(null)
  }

  const importData = (data: unknown) => {
    const lists = parseImport(data)
    addLists(lists)
    setDialog(null)
    toast(`Imported ${lists.length === 1 ? `“${lists[0].title}”` : `${lists.length} lists`}`)
  }

  const duplicateList = () => {
    if (!list) return
    const now = Date.now()
    addLists([
      {
        ...structuredClone(list),
        id: uid(),
        title: `${list.title} (copy)`,
        createdAt: now,
        updatedAt: now,
        entries: list.entries.map((e) => ({ ...e, id: uid() })),
      },
    ])
  }

  const applyCover = (entryId: string, cover: string, title?: string) => {
    if (!list) return
    const entry = list.entries.find((e) => e.id === entryId)
    const patch = title && !entry?.title.trim() ? { cover, title } : { cover }
    dispatch({ type: 'updateEntry', listId: list.id, entryId, patch })
    setCoverEntryId(null)
  }

  const applyCoverFile = async (entryId: string, file: File) => {
    if (!file.type.startsWith('image/')) return toast('That file is not an image.', 'error')
    try {
      applyCover(entryId, await imageFileToDataUrl(file))
    } catch {
      toast('Could not read that image.', 'error')
    }
  }

  return (
    <>
      <Header onNewList={() => setDialog('template')} onImport={() => setDialog('import')} onSettings={() => setDialog('settings')} />

      <div className="layout">
        <Sidebar lists={state.lists} activeId={state.activeId} onSelect={(id) => dispatch({ type: 'selectList', id })} />
        <main>
          {list ? (
            <div className="workspace">
              <ListEditor
                list={list}
                dispatch={dispatch}
                onOpenCover={setCoverEntryId}
                onCoverFile={applyCoverFile}
                onDuplicate={duplicateList}
              />
              <PosterPanel list={list} dispatch={dispatch} />
            </div>
          ) : (
            <Welcome onCreate={createFromTemplate} onImport={() => setDialog('import')} />
          )}
        </main>
      </div>

      <Modal open={dialog === 'template'} wide title="Start a new list" onClose={() => setDialog(null)}>
        <TemplatePicker onPick={createFromTemplate} />
      </Modal>

      <ImportDialog open={dialog === 'import'} onClose={() => setDialog(null)} onImport={importData} />

      <SettingsDialog
        open={dialog === 'settings'}
        settings={state.settings}
        onClose={() => setDialog(null)}
        onSave={(settings) => {
          dispatch({ type: 'updateSettings', patch: settings })
          setDialog(null)
          toast('Settings saved')
        }}
        onExportAll={() => downloadJson({ app: 'trophy-lists', version: 1, lists: state.lists }, 'trophy-lists-backup')}
        onImport={() => setDialog('import')}
      />

      <CoverDialog
        entry={coverEntry}
        rawgKey={state.settings.rawgKey ?? ''}
        onApply={(src, title) => coverEntryId && applyCover(coverEntryId, src, title)}
        onFile={(file) => coverEntryId && applyCoverFile(coverEntryId, file)}
        onClose={() => setCoverEntryId(null)}
        onOpenSettings={() => setDialog('settings')}
      />
    </>
  )
}
