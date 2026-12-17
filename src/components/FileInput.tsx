import type { Ref } from 'react'

interface FileInputProps {
  accept: string
  onFile: (file: File) => void
  ref?: Ref<HTMLInputElement>
}

/** A hidden file input that reports the chosen file, then resets so the same file can be picked again. */
export function FileInput({ accept, onFile, ref }: FileInputProps) {
  return (
    <input
      ref={ref}
      type="file"
      accept={accept}
      hidden
      onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) onFile(file)
      }}
    />
  )
}
