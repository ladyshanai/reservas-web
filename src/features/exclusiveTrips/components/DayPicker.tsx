import { formatLongDate, formatMonthYear } from '../../../shared/format/dates'
import { classNames } from '../../../shared/ui/classNames'
import type { AvailableDay } from '../types'

export interface DayPickerProps {
  readonly days: readonly AvailableDay[]
  readonly selectedDate: string | null
  readonly onSelect: (day: AvailableDay) => void
}

function groupByMonth(days: readonly AvailableDay[]): Map<string, AvailableDay[]> {
  const groups = new Map<string, AvailableDay[]>()
  for (const day of days) {
    const month = day.date.slice(0, 7)
    const group = groups.get(month) ?? []
    group.push(day)
    groups.set(month, group)
  }
  return groups
}

/** Only the days the backend still offers are shown, grouped by month. */
export function DayPicker({ days, selectedDate, onSelect }: DayPickerProps) {
  if (days.length === 0) {
    return <p className="text-slate-600">No hay días disponibles por ahora.</p>
  }

  return (
    <div className="flex flex-col gap-4">
      {[...groupByMonth(days)].map(([month, monthDays]) => (
        <section key={month} aria-label={formatMonthYear(monthDays[0].date)}>
          <h3 className="mb-2 font-semibold first-letter:uppercase">
            {formatMonthYear(monthDays[0].date)}
          </h3>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {monthDays.map((day) => {
              const isSelected = day.date === selectedDate
              return (
                <li key={day.date}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelect(day)}
                    className={classNames(
                      'min-h-11 w-full rounded-lg border px-3 py-2 text-left first-letter:uppercase',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                      isSelected ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white',
                    )}
                  >
                    {formatLongDate(day.date)}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
