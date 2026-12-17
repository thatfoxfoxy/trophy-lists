import { useEffect } from 'react'
import { normalizeList } from '../domain/import'
import { askConfirmation, clearLocationHash } from '../services/browser'
import { creation } from '../services/id'
import { decodeShare, shareCodeFromHash } from '../services/share'
import { useAppCommands } from '../state/store'
import { useToast } from './toast'

/** Offers to add a list opened through a "#share=…" link, on load and whenever the hash changes. */
export function useShareLinkImport(): void {
  const toast = useToast()
  const { addLists } = useAppCommands()

  useEffect(() => {
    const importFromHash = async () => {
      const code = shareCodeFromHash(window.location.hash)
      if (!code) return
      // Clear the hash first, so a reload (or React's double effects in dev) doesn't ask twice.
      clearLocationHash()
      try {
        const shared = normalizeList(await decodeShare(code), creation())
        if (!askConfirmation(`Someone shared the list “${shared.title}” with you.\n\nAdd it to your lists?`)) return
        addLists([shared])
        toast('Shared list added')
      } catch (error) {
        console.error(error)
        toast('This share link is invalid or incomplete.', 'error')
      }
    }
    void importFromHash()
    window.addEventListener('hashchange', importFromHash)
    return () => window.removeEventListener('hashchange', importFromHash)
  }, [addLists, toast])
}
