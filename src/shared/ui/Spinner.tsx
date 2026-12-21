import { LoaderCircle } from 'lucide-react'
import { classNames } from './classNames'

export interface SpinnerProps {
  /** Announced to screen readers and shown next to the icon, e.g. "Cargando reservas…". */
  readonly label?: string
  readonly className?: string
}

/** Loading indicator; with prefers-reduced-motion the icon stays still. */
export function Spinner({ label = 'Cargando…', className }: SpinnerProps) {
  return (
    <p
      role="status"
      className={classNames('flex items-center gap-2 text-sm text-ink-muted', className)}
    >
      <LoaderCircle aria-hidden className="size-5 animate-spin text-brand" />
      {label}
    </p>
  )
}
