import type { ReactNode } from 'react'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { classNames } from '../../../shared/ui/classNames'
import type { Slot } from '../types'

export interface SlotPickerProps {
  readonly slots: readonly Slot[]
  readonly selectedSlotId: number | null
  readonly onSelect: (slot: Slot) => void
  /** Extra line under each departure (free seats, price...), defined by each booking flow. */
  readonly renderDetails?: (slot: Slot) => ReactNode
}

function groupByDate(slots: readonly Slot[]): Map<string, Slot[]> {
  const groups = new Map<string, Slot[]>()
  for (const slot of slots) {
    const group = groups.get(slot.date) ?? []
    group.push(slot)
    groups.set(slot.date, group)
  }
  return groups
}

/** Departures of the chosen day, grouped by day; each one shows its time and route. */
export function SlotPicker({ slots, selectedSlotId, onSelect, renderDetails }: SlotPickerProps) {
  if (slots.length === 0) {
    return <p className="text-slate-600">No hay salidas disponibles en los próximos días.</p>
  }

  return (
    <div className="flex flex-col gap-4">
      {[...groupByDate(slots)].map(([date, daySlots]) => (
        <section key={date} aria-label={formatLongDate(date)}>
          {/* The day is already the title of the modal: only screen readers need it here. */}
          <h3 className="sr-only">{formatLongDate(date)}</h3>
          <ul className="flex flex-col gap-2">
            {daySlots.map((slot) => {
              const isSelected = slot.id === selectedSlotId
              return (
                <li key={slot.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelect(slot)}
                    className={classNames(
                      'flex w-full flex-col rounded-lg border px-3 py-2 text-left',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                      isSelected ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white',
                    )}
                  >
                    <span className="font-semibold">
                      {formatTime(slot.departureTime)} · {slot.route}
                    </span>
                    {renderDetails && <span className="text-sm">{renderDetails(slot)}</span>}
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
