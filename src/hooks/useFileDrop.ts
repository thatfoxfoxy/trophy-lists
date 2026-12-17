import { useState, type DragEvent } from 'react'

/**
 * Lets an element accept a dropped file. Spread `dropZoneProps` on the element and use
 * `isDragging` to highlight it. Drags that carry no files (like text) are ignored.
 */
export function useFileDrop(onFile: (file: File) => void) {
  const [isDragging, setIsDragging] = useState(false)

  const dropZoneProps = {
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      setIsDragging(true)
    },
    onDragLeave: () => setIsDragging(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault()
      setIsDragging(false)
      const file = event.dataTransfer.files[0]
      if (file) onFile(file)
    },
  }

  return { isDragging, dropZoneProps }
}
