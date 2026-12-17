import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ShowToast, type ToastKind } from '../hooks/toast'
import { classNames } from '../utils/class-names'

const VISIBLE_MS: Record<ToastKind, number> = { info: 3000, error: 6000 }

interface Toast {
  message: string
  kind: ToastKind
  visible: boolean
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast>({ message: '', kind: 'info', visible: false })
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const show = useCallback<ShowToast>((message, kind = 'info') => {
    setToast({ message, kind, visible: true })
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setToast((current) => ({ ...current, visible: false })), VISIBLE_MS[kind])
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      <div className={classNames('toast', toast.kind, toast.visible && 'show')} role="status" aria-live="polite">
        {toast.message}
      </div>
    </ToastContext>
  )
}
