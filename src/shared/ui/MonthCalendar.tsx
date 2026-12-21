import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  addDays,
  addMonths,
  daysOfMonth,
  formatLongDate,
  formatMonthYear,
  parseIsoDate,
  startOfMonth,
  toIsoDate,
} from '../format/dates'
import { classNames } from './classNames'

/** How a booking calendar paints a day; only "available" days can be chosen. */
export type DayStatus = 'available' | 'full' | 'unavailable'

export interface MonthCalendarProps {
  /** Selected day, "YYYY-MM-DD", or null when none is chosen yet. */
  readonly value: string | null
  readonly onChange: (isoDate: string) => void
  /** Today, "YYYY-MM-DD": marked in the grid; "Hoy" goes back to it. */
  readonly today: string
  /**
   * Booking mode: paints each day (green available, red full, grey without service), lets only
   * available days be chosen, and arrow keys move the focus without choosing.
   * Without it every day can be chosen and arrow keys choose (admin agenda).
   */
  readonly dayStatus?: (isoDate: string) => DayStatus
  /** First and last months that can be shown ("YYYY-MM-01"). */
  readonly minMonth?: string
  readonly maxMonth?: string
  /** Tells which month the customer moved to, e.g. to load its days. */
  readonly onMonthChange?: (monthStart: string) => void
}

/** Weeks start on Monday, as in Argentina. */
const WEEKDAYS = [
  ['Lu', 'lunes'],
  ['Ma', 'martes'],
  ['Mi', 'miércoles'],
  ['Ju', 'jueves'],
  ['Vi', 'viernes'],
  ['Sá', 'sábado'],
  ['Do', 'domingo'],
] as const

/** Arrow keys move one day or one week; the grid has a single tab stop. */
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
}

const STATUS_LABELS: Record<DayStatus, string> = {
  available: 'disponible',
  full: 'sin lugar',
  unavailable: 'sin servicio',
}

const STATUS_STYLES: Record<DayStatus, string> = {
  available: 'border border-emerald-600 bg-emerald-50 text-emerald-900 hover:bg-emerald-100',
  full: 'cursor-not-allowed border border-red-300 bg-red-50 text-red-700',
  unavailable: 'cursor-not-allowed text-slate-400',
}

const NAV_BUTTON =
  'flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-brand bg-white px-3 ' +
  'font-semibold text-brand hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

function clampMonth(month: string, minMonth?: string, maxMonth?: string): string {
  if (minMonth && month < minMonth) return minMonth
  if (maxMonth && month > maxMonth) return maxMonth
  return month
}

function dayStyle(isSelected: boolean, isToday: boolean, status: DayStatus | undefined) {
  if (isSelected) return 'bg-brand text-white'
  if (status) {
    return classNames(STATUS_STYLES[status], isToday && 'underline decoration-2 underline-offset-4')
  }
  return classNames('hover:bg-slate-100', isToday && 'border border-brand text-brand')
}

/** Month grid always open: one tap picks the day. */
export function MonthCalendar({
  value,
  onChange,
  today,
  dayStatus,
  minMonth,
  maxMonth,
  onMonthChange,
}: MonthCalendarProps) {
  const [month, setMonth] = useState(() => startOfMonth(value ?? today))
  const [shownValue, setShownValue] = useState(value)
  // Booking mode: the day the arrow keys reached, not chosen yet.
  const [focusedDay, setFocusedDay] = useState<string | null>(null)
  // A day chosen from outside (admin: URL, "Hoy", arrow keys) brings its month into view.
  // In booking mode a day is only chosen from the visible month, so this never moves it.
  if (value !== shownValue) {
    setShownValue(value)
    if (value) setMonth(startOfMonth(value))
  }

  const gridRef = useRef<HTMLTableElement>(null)
  const shouldFocus = useRef(false)
  useEffect(() => {
    if (shouldFocus.current) {
      shouldFocus.current = false
      gridRef.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus()
    }
  }, [value, focusedDay])

  const days = daysOfMonth(month)
  // Monday = 0 ... Sunday = 6: empty cells before the 1st.
  const leadingBlanks = (parseIsoDate(month).getDay() + 6) % 7
  const cells: (string | null)[] = [...Array<null>(leadingBlanks).fill(null), ...days]
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, index) =>
    cells.slice(index * 7, index * 7 + 7),
  )
  const focusable =
    [focusedDay, value].find((day) => day !== null && days.includes(day)) ??
    days.find((day) => dayStatus?.(day) === 'available') ??
    month

  // Told in the same event, so the parent loads the new month in the same render (no flash of old days).
  const showMonth = (next: string) => {
    const shown = clampMonth(next, minMonth, maxMonth)
    setMonth(shown)
    onMonthChange?.(shown)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, day: string) => {
    const step = KEY_STEPS[event.key]
    if (step === undefined) return
    event.preventDefault()
    const next = toIsoDate(addDays(parseIsoDate(day), step))
    const nextMonth = startOfMonth(next)
    if (nextMonth !== clampMonth(nextMonth, minMonth, maxMonth)) return
    shouldFocus.current = true
    if (dayStatus) {
      setFocusedDay(next)
      if (nextMonth !== month) showMonth(nextMonth)
    } else {
      onChange(next)
    }
  }

  const choose = (day: string) => {
    if (dayStatus && dayStatus(day) !== 'available') return
    setFocusedDay(null)
    onChange(day)
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className={NAV_BUTTON}
          aria-label="Mes anterior"
          disabled={Boolean(minMonth && month <= minMonth)}
          onClick={() => showMonth(addMonths(month, -1))}
        >
          ‹
        </button>
        <p aria-live="polite" className="font-bold first-letter:uppercase">
          {formatMonthYear(month)}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className={NAV_BUTTON}
            onClick={() => (dayStatus ? showMonth(startOfMonth(today)) : onChange(today))}
          >
            Hoy
          </button>
          <button
            type="button"
            className={NAV_BUTTON}
            aria-label="Mes siguiente"
            disabled={Boolean(maxMonth && month >= maxMonth)}
            onClick={() => showMonth(addMonths(month, 1))}
          >
            ›
          </button>
        </div>
      </div>

      <table ref={gridRef} className="w-full table-fixed border-collapse text-center">
        <caption className="sr-only">Elegí un día de {formatMonthYear(month)}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map(([short, long]) => (
              <th key={short} scope="col" abbr={long} className="pb-1 text-sm text-slate-600">
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.find(Boolean)}>
              {week.map((day, index) => {
                if (!day) return <td key={`blank-${index}`} className="p-0.5" />
                const status = dayStatus?.(day)
                return (
                  <td key={day} className="p-0.5">
                    <button
                      type="button"
                      tabIndex={day === focusable ? 0 : -1}
                      aria-label={
                        status
                          ? `${formatLongDate(day)}, ${STATUS_LABELS[status]}`
                          : formatLongDate(day)
                      }
                      aria-pressed={day === value}
                      aria-disabled={status && status !== 'available' ? true : undefined}
                      aria-current={day === today ? 'date' : undefined}
                      onClick={() => choose(day)}
                      onKeyDown={(event) => onKeyDown(event, day)}
                      className={classNames(
                        'flex min-h-11 w-full items-center justify-center rounded-lg font-medium',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                        dayStyle(day === value, day === today, status),
                      )}
                    >
                      {Number(day.slice(8))}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {dayStatus && <CalendarLegend />}
    </div>
  )
}

function CalendarLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700" aria-label="Referencias">
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-3 rounded border border-emerald-600 bg-emerald-50" />
        Disponible
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-3 rounded border border-red-300 bg-red-50" />
        Sin lugar
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-3 rounded border border-slate-200 bg-white" />
        Sin servicio
      </li>
    </ul>
  )
}
