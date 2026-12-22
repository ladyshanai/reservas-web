import { CircleCheck, Clock } from 'lucide-react'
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
    return (
      <p className="text-sm text-ink-muted">No hay salidas disponibles en los próximos días.</p>
    )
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
                      'focus-ring flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left transition-colors',
                      isSelected
                        ? 'border-brand bg-brand-soft ring-1 ring-brand'
                        : 'border-line-strong bg-surface hover:border-ink-muted hover:bg-canvas',
                    )}
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex items-center gap-2 font-semibold text-ink">
                        <Clock aria-hidden className="size-4 shrink-0 text-ink-muted" />
                        <span>
                          {formatTime(slot.departureTime)} · {slot.route}
                        </span>
                      </span>
                      {renderDetails && (
                        // The muted gray lacks contrast on the tinted background of the chosen one.
                        <span
                          className={classNames(
                            'text-sm',
                            isSelected ? 'text-ink' : 'text-ink-muted',
                          )}
                        >
                          {renderDetails(slot)}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
                    )}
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
