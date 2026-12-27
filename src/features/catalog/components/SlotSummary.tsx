import { Clock } from 'lucide-react'
import type { ReactNode } from 'react'
import { departureName } from '../departureName'
import type { Departure } from '../types'

export interface SlotSummaryProps {
  readonly slot: Pick<Departure, 'departureTime' | 'route'>
  readonly details?: ReactNode
}

/** The only departure of the day, shown instead of a picker. */
export function SlotSummary({ slot, details }: SlotSummaryProps) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-line bg-canvas px-4 py-3">
      <p className="flex items-center gap-2 font-semibold text-ink">
        <Clock aria-hidden className="size-4 shrink-0 text-ink-muted" />
        <span>{departureName(slot)}</span>
      </p>
      {details && <p className="text-sm text-ink-muted">{details}</p>}
    </div>
  )
}
