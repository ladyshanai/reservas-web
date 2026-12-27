import { CalendarDays } from 'lucide-react'
import { formatDayTitle, formatTime } from '../format/dates'
import { Button } from '../ui'

export interface TripSummaryProps {
  readonly date: string
  readonly time: string
  readonly route: string | null | undefined
  /** What "Cambiar" changes, for who cannot see what is next to it. */
  readonly changeLabel?: string
  readonly onChange: () => void
}

/** The chosen day and time, in sight while the rest is filled in. */
export function TripSummary({
  date,
  time,
  route,
  changeLabel = 'Cambiar la salida',
  onChange,
}: TripSummaryProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-brand-soft px-4 py-2.5">
      <CalendarDays aria-hidden className="size-5 shrink-0 text-brand" />
      <p className="flex min-w-0 flex-1 flex-col text-sm text-ink">
        <strong className="font-semibold">
          {formatDayTitle(date)}, {formatTime(time)} h
        </strong>
        {route}
      </p>
      <Button
        variant="ghost"
        size="sm"
        className="-mr-2 !w-auto"
        aria-label={changeLabel}
        onClick={onChange}
      >
        Cambiar
      </Button>
    </div>
  )
}
