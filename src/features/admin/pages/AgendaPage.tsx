import { useSearchParams } from 'react-router'
import { addDays, formatLongDate, parseIsoDate, toIsoDate } from '../../../shared/format/dates'
import { useToday } from '../../../shared/hooks/useToday'
import { Alert, Button, TextField } from '../../../shared/ui'
import { AdminExclusiveTripCard } from '../components/AdminExclusiveTripCard'
import { AgendaSlotCard } from '../components/AgendaSlotCard'
import { useAgenda } from '../hooks/useAdmin'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
/** Day in the URL (?fecha=2026-12-14), so a reload or the back button keeps it. */
const DATE_PARAM = 'fecha'

export function AgendaPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const today = useToday()
  const requested = searchParams.get(DATE_PARAM) ?? ''
  const date = ISO_DATE.test(requested) ? requested : today
  const agenda = useAgenda(date)

  const goTo = (isoDate: string) => {
    if (ISO_DATE.test(isoDate)) {
      setSearchParams({ [DATE_PARAM]: isoDate })
    }
  }
  const shift = (days: number) => goTo(toIsoDate(addDays(parseIsoDate(date), days)))
  const isEmpty =
    agenda.data && agenda.data.slots.length === 0 && agenda.data.exclusiveTrips.length === 0

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">Agenda del {formatLongDate(date)}</h1>
      <div className="flex flex-wrap items-end gap-2">
        <Button variant="secondary" onClick={() => shift(-1)}>
          Día anterior
        </Button>
        <Button variant="secondary" onClick={() => shift(1)}>
          Día siguiente
        </Button>
        <TextField
          label="Ir a la fecha"
          type="date"
          value={date}
          onChange={(event) => goTo(event.target.value)}
        />
      </div>

      {agenda.isPending && <p className="text-slate-600">Cargando agenda…</p>}
      {agenda.isError && <Alert tone="error">{agenda.error.message}</Alert>}
      {isEmpty && <p className="text-slate-600">No hay salidas ni viajes este día.</p>}

      {agenda.data?.slots.map((item) => (
        <AgendaSlotCard key={item.slot.id} item={item} />
      ))}

      {agenda.data && agenda.data.exclusiveTrips.length > 0 && (
        <section aria-labelledby="agenda-exclusive-title" className="flex flex-col gap-3">
          <h2 id="agenda-exclusive-title" className="text-lg font-bold">
            Viajes exclusivos
          </h2>
          {agenda.data.exclusiveTrips.map((item) => (
            <AdminExclusiveTripCard key={item.trip.id} item={item} />
          ))}
        </section>
      )}
    </div>
  )
}
