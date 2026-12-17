import { useCallback } from 'react'
import { imageFileToDataUrl, isImageFile } from '../services/files'
import { useListCommands } from '../state/store'
import { useToast } from './toast'

/** Setting an entry's cover from an uploaded file, plus the plain `setCover` command. Both are stable. */
export function useCoverActions(listId: string) {
  const toast = useToast()
  const { setCover } = useListCommands(listId)

  /** Shrinks an uploaded image and stores it inline. Returns whether it worked. */
  const setCoverFromFile = useCallback(
    async (entryId: string, file: File): Promise<boolean> => {
      if (!isImageFile(file)) {
        toast('That file is not an image.', 'error')
        return false
      }
      try {
        setCover(entryId, await imageFileToDataUrl(file))
        return true
      } catch {
        toast('Could not read that image.', 'error')
        return false
      }
    },
    [setCover, toast],
  )

  return { setCover, setCoverFromFile }
}
