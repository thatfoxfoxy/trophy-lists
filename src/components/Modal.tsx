import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { classNames } from '../utils/class-names'

interface ModalProps {
  open: boolean
  title: ReactNode
  onClose: () => void
  wide?: boolean
  children: ReactNode
}

/** Whether a click on the <dialog> element landed on its backdrop, outside the dialog box. */
function isBackdropClick(event: MouseEvent<HTMLDialogElement>): boolean {
  if (event.target !== event.currentTarget) return false
  const box = event.currentTarget.getBoundingClientRect()
  return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
}

/** A native <dialog> modal. Children only mount while open, so their state resets on every open. */
export function Modal({ open, title, onClose, wide, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className={classNames('dialog', wide && 'wide')}
      onClose={onClose}
      onClick={(event) => isBackdropClick(event) && onClose()}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button type="button" className="btn ghost icon" aria-label="Close" onClick={onClose}>
          ✕
        </button>
      </div>
      {open && children}
    </dialog>
  )
}
