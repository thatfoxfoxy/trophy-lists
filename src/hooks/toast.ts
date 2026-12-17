import { createContext, useContext } from 'react'

export type ToastKind = 'info' | 'error'
export type ShowToast = (message: string, kind?: ToastKind) => void

export const ToastContext = createContext<ShowToast>(() => {})

/** Shows a short message at the bottom of the screen. */
export const useToast = (): ShowToast => useContext(ToastContext)
