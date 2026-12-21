import { useEffect, useId, useRef, type ReactNode } from 'react'

export interface ModalProps {
  readonly isOpen: boolean
  readonly title: string
  readonly onClose: () => void
  readonly children: ReactNode
}

/**
 * Native modal <dialog>: the browser traps the focus, makes the page behind inert
 * and closes it with Escape. A click on the dark background also closes it.
 */
export function Modal({ isOpen, title, onClose, children }: ModalProps) {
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
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto w-full max-w-lg rounded-xl p-0 backdrop:bg-slate-900/50"
    >
      {isOpen && (
        <div className="flex max-h-[85vh] flex-col gap-3 overflow-y-auto p-4">
          <div className="flex items-start justify-between gap-2">
            <h2 id={titleId} className="text-lg font-bold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-lg px-3 font-semibold text-brand hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand"
            >
              Cerrar
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
