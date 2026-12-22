import { useNow } from '../../../shared/hooks/useNow'
import { Card } from '../../../shared/ui'
import { summarizeDay } from '../departures'
import type { AgendaSlot } from '../types'

/** The day in three numbers, all counted from its departures. */
export function DaySummary({ slots }: { readonly slots: readonly AgendaSlot[] }) {
  const now = useNow()
  const summary = summarizeDay(slots, now)
  const items = [
    { label: 'Reservas confirmadas', value: summary.confirmedBookings },
    { label: 'Salidas activas', value: summary.activeDepartures },
    // Nobody can take a seat on a departure that already left: then the taken ones are shown.
    summary.freeSeats === null
      ? { label: 'Lugares ocupados', value: `${summary.bookedSeats} de ${summary.capacity}` }
      : { label: 'Lugares libres', value: summary.freeSeats },
  ]
  return (
    <Card padding="none">
      <dl aria-label="Resumen del día" className="grid grid-cols-3 divide-x divide-line">
        {items.map(({ label, value }) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-0.5 px-3 py-3 sm:px-4">
            <dt className="text-xs text-ink-muted">{label}</dt>
            <dd className="text-xl font-semibold tracking-tight text-ink tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
