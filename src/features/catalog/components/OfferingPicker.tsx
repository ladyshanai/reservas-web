import { classNames } from '../../../shared/ui/classNames'
import type { Offering } from '../types'

export interface OfferingPickerProps {
  readonly offerings: readonly Offering[]
  readonly selectedId: number | null
  readonly onSelect: (offeringId: number) => void
}

export function OfferingPicker({ offerings, selectedId, onSelect }: OfferingPickerProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {offerings.map((offering) => (
        <button
          key={offering.id}
          type="button"
          aria-pressed={offering.id === selectedId}
          onClick={() => onSelect(offering.id)}
          className={classNames(
            'focus-ring min-h-11 rounded-lg border px-4 py-2 text-sm font-medium transition-colors',
            offering.id === selectedId
              ? 'border-brand bg-brand-soft text-brand ring-1 ring-brand'
              : 'border-line-strong bg-surface text-ink hover:border-ink-muted',
          )}
        >
          {offering.name}
        </button>
      ))}
    </div>
  )
}
