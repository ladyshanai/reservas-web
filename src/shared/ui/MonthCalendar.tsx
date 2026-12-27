import { Check, ChevronLeft, ChevronRight, Lock, X, type LucideIcon } from 'lucide-react'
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

/**
 * How a booking calendar paints a day; only "available" days can be chosen. "closed" is a day off of
 * the company and "unavailable" a coming day without service; "past" days are shown fainter.
 */
export type DayStatus = 'available' | 'full' | 'closed' | 'unavailable' | 'past'

export interface MonthCalendarProps {
  /** Selected day, "YYYY-MM-DD", or null when none is chosen yet. */
  readonly value: string | null
  readonly onChange: (isoDate: string) => void
  /** Today, "YYYY-MM-DD": marked in the grid; "Hoy" goes back to it. */
  readonly today: string
  /**
   * Booking mode: paints each day (available, full, closed, without service), lets only
   * available days be chosen, and arrow keys move the focus without choosing.
   * Without it every day can be chosen and arrow keys choose (admin agenda).
   */
  readonly dayStatus?: (isoDate: string) => DayStatus
  /** First and last months that can be shown ("YYYY-MM-01"). */
  readonly minMonth?: string
  readonly maxMonth?: string
  /** Tells which month is shown, e.g. to load its days. */
  readonly onMonthChange?: (monthStart: string) => void
  /** Without dayStatus: days before this one cannot be chosen. */
  readonly minDate?: string
  /**
   * Whether arrow keys choose the day they reach (default, the page follows it) or only move the
   * focus and Enter chooses (date pickers). Booking mode always moves.
   */
  readonly arrowKeys?: 'choose' | 'move'
  /** Without dayStatus: a small mark under some days that says something about them. */
  readonly dayMark?: (isoDate: string) => DayMark | undefined
}

/** A dot, a ring or a dash (they differ in shape, not only in color), with the words that explain it. */
export interface DayMark {
  readonly shape: 'dot' | 'ring' | 'dash'
  /** Read after the date, e.g. "con salidas". */
  readonly label: string
}

const MARK_STYLES: Record<DayMark['shape'], string> = {
  dot: 'size-1.5 bg-brand',
  ring: 'size-1.5 border border-ink-muted',
  dash: 'h-1 w-3.5 bg-danger',
}

export function DayMarkIcon({ shape }: { readonly shape: DayMark['shape'] }) {
  return (
    <span aria-hidden className={classNames('block shrink-0 rounded-full', MARK_STYLES[shape])} />
  )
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
  full: 'completo',
  closed: 'cerrado',
  unavailable: 'sin servicio',
  past: 'fecha pasada',
}

/**
 * Each state differs in more than color: a dot for available days, a cross for full ones, a lock and
 * stripes for closed ones, nothing for days without service, and past days are fainter.
 */
const STATUS_STYLES: Record<DayStatus, string> = {
  available:
    'border border-success-line bg-success-soft font-semibold text-success-ink hover:border-success hover:bg-success-line',
  full: 'cursor-not-allowed border border-danger-line bg-danger-soft text-danger-ink',
  closed: 'day-closed cursor-not-allowed border border-line text-ink',
  unavailable: 'cursor-not-allowed text-ink-muted',
  past: 'cursor-not-allowed text-ink-subtle opacity-70',
}

const STATUS_ICONS: Partial<Record<DayStatus, LucideIcon>> = { full: X, closed: Lock }

/** Under the number, so the state can be told without the color. */
function StatusMark({ status }: { readonly status: DayStatus | 'chosen' | undefined }) {
  if (status === 'available') {
    return <span aria-hidden className="my-1 size-1 rounded-full bg-success" />
  }
  const Icon = status === 'chosen' ? Check : status && STATUS_ICONS[status]
  return Icon ? <Icon aria-hidden strokeWidth={3} className="size-3" /> : null
}

const NAV_BUTTON =
  'focus-ring flex size-11 items-center justify-center rounded-lg border border-line bg-surface text-ink ' +
  'transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface'

function clampMonth(month: string, minMonth?: string, maxMonth?: string): string {
  if (minMonth && month < minMonth) return minMonth
  if (maxMonth && month > maxMonth) return maxMonth
  return month
}

const CELL = 'px-[0.5px] py-px sm:p-0.5'

/** Today keeps its own mark when it is also the chosen day: an inner frame on the filled day. */
const SELECTED_TODAY =
  'before:absolute before:inset-1 before:rounded-md before:border-2 before:border-on-brand'

function dayStyle(isSelected: boolean, status: DayStatus | undefined) {
  if (isSelected) return 'bg-brand font-semibold text-on-brand shadow-sm'
  if (status) return STATUS_STYLES[status]
  return 'text-ink hover:bg-surface-muted'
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
  minDate,
  arrowKeys = 'choose',
  dayMark,
}: MonthCalendarProps) {
  const [month, setMonth] = useState(() => startOfMonth(value ?? today))
  const [shownValue, setShownValue] = useState(value)
  const arrowsOnlyMove = dayStatus !== undefined || arrowKeys === 'move'
  // The day the arrow keys reached, not chosen yet.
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

  const isChoosable = (day: string) =>
    dayStatus ? dayStatus(day) === 'available' : !minDate || day >= minDate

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
    if (arrowsOnlyMove) {
      setFocusedDay(next)
      if (nextMonth !== month) showMonth(nextMonth)
    } else {
      onChange(next)
    }
  }

  const choose = (day: string) => {
    if (!isChoosable(day)) return
    setFocusedDay(null)
    onChange(day)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p
          aria-live="polite"
          className="text-base font-semibold tracking-tight first-letter:uppercase"
        >
          {formatMonthYear(month)}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            className={`${NAV_BUTTON} w-auto px-3 text-sm font-medium`}
            onClick={() => {
              // Also when today is already chosen: the calendar may be showing another month.
              showMonth(startOfMonth(today))
              if (!dayStatus) choose(today)
            }}
          >
            Hoy
          </button>
          <button
            type="button"
            className={NAV_BUTTON}
            aria-label="Mes anterior"
            disabled={Boolean(minMonth && month <= minMonth)}
            onClick={() => showMonth(addMonths(month, -1))}
          >
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <button
            type="button"
            className={NAV_BUTTON}
            aria-label="Mes siguiente"
            disabled={Boolean(maxMonth && month >= maxMonth)}
            onClick={() => showMonth(addMonths(month, 1))}
          >
            <ChevronRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>

      {/* On phones the grid takes the side padding of its card, so each day stays 44 px wide. */}
      <table
        ref={gridRef}
        className="-mx-4 w-[calc(100%+2rem)] table-fixed border-collapse text-center sm:mx-0 sm:w-full"
      >
        <caption className="sr-only">Elegí un día de {formatMonthYear(month)}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map(([short, long]) => (
              <th
                key={short}
                scope="col"
                abbr={long}
                className="pb-2 text-xs font-medium tracking-wide text-ink-muted uppercase"
              >
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week.find(Boolean)}>
              {week.map((day, index) => {
                if (!day) return <td key={`blank-${index}`} className={CELL} />
                // In a picker, days before the first allowed one look like past days.
                const status = dayStatus?.(day) ?? (isChoosable(day) ? undefined : 'past')
                const mark = dayStatus ? undefined : dayMark?.(day)
                const isToday = day === today
                const isSelected = day === value
                return (
                  <td key={day} className={CELL}>
                    <button
                      type="button"
                      tabIndex={day === focusable ? 0 : -1}
                      aria-label={[
                        formatLongDate(day),
                        status && STATUS_LABELS[status],
                        mark?.label,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                      aria-pressed={isSelected}
                      aria-disabled={isChoosable(day) ? undefined : true}
                      aria-current={isToday ? 'date' : undefined}
                      onClick={() => choose(day)}
                      onKeyDown={(event) => onKeyDown(event, day)}
                      className={classNames(
                        'relative flex h-11 w-full flex-col items-center justify-center rounded-lg text-sm transition-colors sm:h-12',
                        'focus-ring',
                        dayStyle(isSelected, status),
                        isToday &&
                          (isSelected
                            ? SELECTED_TODAY
                            : 'font-semibold ring-2 ring-brand ring-inset'),
                      )}
                    >
                      {Number(day.slice(8))}
                      {mark && (
                        <span
                          className={classNames(
                            'absolute bottom-1.5',
                            isSelected && 'brightness-0 invert',
                          )}
                        >
                          <DayMarkIcon shape={mark.shape} />
                        </span>
                      )}
                      {dayStatus && <StatusMark status={isSelected ? 'chosen' : status} />}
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

const LEGEND: readonly { readonly label: string; readonly status: DayStatus }[] = [
  { label: 'Disponible', status: 'available' },
  { label: 'Completo', status: 'full' },
  { label: 'Cerrado', status: 'closed' },
  { label: 'Sin servicio', status: 'unavailable' },
]

function CalendarLegend() {
  return (
    <ul
      className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-sm text-ink-muted"
      aria-label="Referencias"
    >
      {LEGEND.map(({ label, status }) => (
        <li key={label} className="flex items-center gap-2">
          <span
            aria-hidden
            className={classNames(
              'flex size-7 shrink-0 items-center justify-center rounded-md',
              STATUS_STYLES[status],
              status === 'unavailable' && 'border border-dashed border-line-strong',
            )}
          >
            <StatusMark status={status} />
          </span>
          {label}
        </li>
      ))}
    </ul>
  )
}
