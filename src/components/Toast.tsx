import { useCallback, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ShowToast, type ToastKind } from './toast-context'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; kind: ToastKind; visible: boolean }>({
    message: '',
    kind: 'info',
    visible: false,
  })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const show = useCallback<ShowToast>((message, kind = 'info') => {
    setToast({ message, kind, visible: true })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), kind === 'error' ? 6000 : 3000)
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      <div className={`toast ${toast.kind} ${toast.visible ? 'show' : ''}`} role="status" aria-live="polite">
        {toast.message}
      </div>
    </ToastContext>
  )
}
