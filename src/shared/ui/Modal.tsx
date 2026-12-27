import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

export interface ModalProps {
  readonly isOpen: boolean
  readonly title: string
  /** Optional line under the title. */
  readonly description?: ReactNode
  readonly onClose: () => void
  readonly children: ReactNode
}

/**
 * Native modal <dialog>: the browser traps the focus, makes the page behind inert
 * and closes it with Escape. A click on the dark background also closes it.
 * On phones it opens as a sheet from the bottom; from sm up, centered.
 */
export function Modal({ isOpen, title, description, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(event) => {
        // Not the one of a dialog opened from this one.
        if (event.target === event.currentTarget) onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="modal-panel mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-2xl bg-surface p-0 text-ink shadow-lg backdrop:bg-overlay sm:m-auto sm:rounded-2xl"
    >
      {isOpen && (
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2
                id={titleId}
                className="text-lg font-semibold tracking-tight first-letter:uppercase"
              >
                {title}
              </h2>
              {description && <p className="text-sm text-ink-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="focus-ring -mt-1 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <div className="flex flex-col gap-4 overflow-y-auto px-5 py-5">{children}</div>
        </div>
      )}
    </dialog>
  )
}
