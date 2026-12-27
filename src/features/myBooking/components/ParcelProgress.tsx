import { Check } from 'lucide-react'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { classNames } from '../../../shared/ui/classNames'

const STEPS: readonly { readonly status: BookingStatus; readonly label: string }[] = [
  { status: 'REQUESTED', label: 'Pedido enviado' },
  { status: 'QUOTED', label: 'Precio recibido' },
  { status: 'CONFIRMED', label: 'Confirmado' },
  { status: 'PICKED_UP', label: 'Retirado' },
  { status: 'COMPLETED', label: 'Entregado' },
]

/** How far a parcel got. Nothing for one that was cancelled or rejected: it goes nowhere. */
export function ParcelProgress({ status }: { readonly status: BookingStatus }) {
  const reached = STEPS.findIndex((step) => step.status === status)
  if (reached === -1) return null
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-4">
      <h3 className="font-semibold text-ink">Seguimiento</h3>
      <ol className="flex flex-col gap-2.5 text-sm">
        {STEPS.map(({ status: step, label }, index) => {
          const isDone = index <= reached
          return (
            <li
              key={step}
              aria-current={index === reached ? 'step' : undefined}
              className={classNames(
                'flex items-center gap-3',
                isDone ? 'font-medium text-ink' : 'text-ink-muted',
              )}
            >
              <span
                className={classNames(
                  'flex size-6 shrink-0 items-center justify-center rounded-full border',
                  isDone ? 'border-brand bg-brand text-on-brand' : 'border-line-strong bg-surface',
                )}
              >
                {isDone && <Check aria-hidden className="size-4" />}
              </span>
              {label}
              <span className="sr-only">{isDone ? ' (listo)' : ' (pendiente)'}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
