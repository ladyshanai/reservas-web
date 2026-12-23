import { useState } from 'react'
import type { CalendarDay } from '../../../shared/booking/calendar'
import { startOfMonth } from '../../../shared/format/dates'
import { DayMarkIcon, MonthCalendar, type DayMark } from '../../../shared/ui'
import { useBookedDays } from '../hooks/useBookedDays'
import { useDepartureDays } from '../hooks/useDepartureDays'

export interface DoorToDoorCalendarProps {
  readonly value: string
  readonly today: string
  readonly onChange: (isoDate: string) => void
}

/** One mark per day: full departures first, then bookings, then departures still empty. */
function markOf(bookings: number, departures: CalendarDay['status'] | undefined) {
  const label = [
    bookings > 0 && (bookings === 1 ? '1 reserva' : `${bookings} reservas`),
    departures && (departures === 'FULL' ? 'con salidas completas' : 'con salidas'),
  ]
    .filter(Boolean)
    .join(', ')
  if (departures === 'FULL') return { shape: 'dash', label } satisfies DayMark
  if (bookings > 0) return { shape: 'dot', label } satisfies DayMark
  return departures && ({ shape: 'ring', label } satisfies DayMark)
}

/** Calendar of the panel: every day can be chosen; marks the ones with bookings or departures. */
export function DoorToDoorCalendar({ value, today, onChange }: DoorToDoorCalendarProps) {
  const [month, setMonth] = useState(() => startOfMonth(value))
  const [shownValue, setShownValue] = useState(value)
  // The calendar moves to the month of a day chosen from outside (URL, back button): follow it.
  if (value !== shownValue) {
    setShownValue(value)
    setMonth(startOfMonth(value))
  }
  const departures = useDepartureDays(month, today)
  const booked = useBookedDays(month)

  return (
    <div className="flex flex-col gap-3">
      <MonthCalendar
        value={value}
        today={today}
        onChange={onChange}
        onMonthChange={setMonth}
        dayMark={(day) => markOf(booked.countOf(day), departures.statusOf(day))}
      />
      {departures.isError || booked.isError ? (
        <p role="status" className="border-t border-line pt-3 text-sm text-ink-muted">
          No se pudieron cargar todas las marcas del calendario.
        </p>
      ) : (
        <ul
          aria-label="Referencias"
          className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-3 text-xs text-ink-muted"
        >
          <li className="flex items-center gap-2">
            <span aria-hidden className="size-3 rounded-sm border-2 border-brand" /> Hoy
          </li>
          <li className="flex items-center gap-2">
            <DayMarkIcon shape="dot" /> Con reservas
          </li>
          <li className="flex items-center gap-2">
            <DayMarkIcon shape="ring" /> Salidas sin reservas
          </li>
          <li className="flex items-center gap-2">
            <DayMarkIcon shape="dash" /> Salidas completas
          </li>
        </ul>
      )}
    </div>
  )
}
