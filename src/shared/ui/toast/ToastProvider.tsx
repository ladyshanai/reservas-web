import { CircleAlert, CircleCheck, Info, X, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { classNames } from '../classNames'
import { ToastContext, type ToastOptions, type ToastTone } from './toastContext'

/**
 * Long enough to read a short sentence. Toasts only confirm what the page already shows (e.g.
 * the new item in its list), so they may go away on their own; they can also be closed by hand.
 */
export const TOAST_DURATION_MS = 5000
const MAX_TOASTS = 3

interface ToastItem extends ToastOptions {
  readonly id: number
}

const ICONS: Record<ToastTone, { readonly icon: LucideIcon; readonly color: string }> = {
  success: { icon: CircleCheck, color: 'text-success' },
  info: { icon: Info, color: 'text-brand' },
  error: { icon: CircleAlert, color: 'text-danger' },
}

/** Keeps the toasts and shows them in a polite live region at the bottom right (bottom on phones). */
export function ToastProvider({ children }: { readonly children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback((options: ToastOptions) => {
    nextId.current += 1
    const id = nextId.current
    setToasts((current) => [...current, { ...options, id }].slice(-MAX_TOASTS))
  }, [])

  const api = useMemo(() => ({ show }), [show])

  return (
    <ToastContext value={api}>
      {children}
      <div
        role="region"
        aria-label="Notificaciones"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:items-end"
      >
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  )
}

function Toast({
  toast,
  onDismiss,
}: {
  readonly toast: ToastItem
  readonly onDismiss: (id: number) => void
}) {
  const { icon: Icon, color } = ICONS[toast.tone ?? 'success']
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), TOAST_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [toast.id, onDismiss])

  return (
    <div className="toast-enter pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-surface p-4 text-ink shadow-lg">
      <Icon aria-hidden className={classNames('mt-0.5 size-5 shrink-0', color)} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold">{toast.title}</p>
        {toast.description && <p className="text-sm text-ink-muted">{toast.description}</p>}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Cerrar notificación"
        className="focus-ring -mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  )
}
