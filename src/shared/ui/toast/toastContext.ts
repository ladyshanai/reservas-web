import { createContext, useContext } from 'react'

export type ToastTone = 'success' | 'info' | 'error'

export interface ToastOptions {
  readonly tone?: ToastTone
  readonly title: string
  readonly description?: string
}

export interface ToastApi {
  readonly show: (options: ToastOptions) => void
}

export const ToastContext = createContext<ToastApi | null>(null)

/** Short confirmation after an action ("Bloqueo creado"). Errors next to the form stay in an Alert. */
export function useToast(): ToastApi {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast needs a <ToastProvider> above it')
  return api
}
