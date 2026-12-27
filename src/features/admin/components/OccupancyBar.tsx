import { useNow } from '../../../shared/hooks/useNow'
import { classNames } from '../../../shared/ui/classNames'
import { freeSeats, hasDeparted } from '../departures'
import type { AdminSlot } from '../types'

/** From here on there are few seats left. */
const HIGH_PERCENT = 75

/**
 * "2 de 4 lugares · 2 libres" with a bar. Seats held by a pending payment count as taken. Nothing on
 * departures without seats.
 */
export function OccupancyBar({ slot }: { readonly slot: AdminSlot }) {
  const now = useNow()
  if (slot.capacity === null) return null
  const free = freeSeats(slot)
  const isFull = free === 0
  const percent = slot.capacity === 0 ? 0 : Math.min(100, (slot.bookedSeats / slot.capacity) * 100)
  return (
    <div className="flex w-40 max-w-full flex-col gap-1.5">
      <p className="text-xs text-ink">
        <span className="font-semibold tabular-nums">
          {`${slot.bookedSeats} de ${slot.capacity} lugares`}
        </span>
        {isFull && <span className="font-medium text-danger-ink"> · Completa</span>}
        {!isFull && !hasDeparted(slot, now) && (
          <span className="tabular-nums">{free === 1 ? ' · 1 libre' : ` · ${free} libres`}</span>
        )}
      </p>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-line">
        <div
          className={classNames(
            'h-full rounded-full',
            isFull ? 'bg-danger' : percent >= HIGH_PERCENT ? 'bg-warning' : 'bg-brand',
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
