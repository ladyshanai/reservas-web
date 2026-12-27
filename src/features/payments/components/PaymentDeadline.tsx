import { Timer } from 'lucide-react'
import { clockOffsetMs } from '../../../shared/api'
import { formatDeadline } from '../../../shared/format/dates'
import { useToday } from '../../../shared/hooks/useToday'
import { Countdown } from '../../../shared/ui'

export interface PaymentDeadlineProps {
  /** ISO instant set by the backend. */
  readonly dueAt: string
  /** What is kept meanwhile, e.g. "los lugares". */
  readonly held: string
  /** Little time is left: it is counted on screen. */
  readonly isSoon: boolean
}

/** Until when a booking waits for its payment. */
export function PaymentDeadline({ dueAt, held, isSoon }: PaymentDeadlineProps) {
  const today = useToday()
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-warning-line bg-warning-soft px-4 py-3 text-warning-ink">
      <p className="flex items-start gap-2 text-sm">
        <Timer aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          Te guardamos {held} hasta las {formatDeadline(dueAt, today)}. Si no pagás a tiempo, la
          reserva se cancela sola.
        </span>
      </p>
      {isSoon && (
        <Countdown label="Tiempo para pagar" deadline={dueAt} clockOffsetMs={clockOffsetMs()} />
      )}
    </div>
  )
}
