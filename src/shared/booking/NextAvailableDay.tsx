import { CalendarDays } from 'lucide-react'
import { formatDayTitle, formatLongDate } from '../format/dates'
import { Button, Card } from '../ui'
import { nextAvailableDay } from './calendar'
import { useBookingDays, type BookingDaysSource } from './useBookingDays'

export interface NextAvailableDayProps {
  readonly source: BookingDaysSource
  readonly onSelect: (isoDate: string) => void
  readonly className?: string
}

/** The first day with room, so nobody has to look for it month by month. Nothing if there is none. */
export function NextAvailableDay({ source, onSelect, className }: NextAvailableDayProps) {
  const { days } = useBookingDays(source)
  const date = nextAvailableDay(days.data ?? [])
  if (!date) return null
  return (
    <Card className={className}>
      <div className="flex items-center gap-3">
        <CalendarDays aria-hidden className="size-5 shrink-0 text-brand" />
        <p className="flex min-w-0 flex-1 flex-col text-sm text-ink-muted">
          Próxima fecha con lugar
          <strong className="font-semibold text-ink">{formatDayTitle(date)}</strong>
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="-mr-2 !w-auto"
          aria-label={`Elegir el ${formatLongDate(date)}`}
          onClick={() => onSelect(date)}
        >
          Elegir
        </Button>
      </div>
    </Card>
  )
}
