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
            'min-h-11 rounded-lg border px-3 py-2',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
            offering.id === selectedId
              ? 'border-brand bg-brand text-white'
              : 'border-slate-300 bg-white',
          )}
        >
          {offering.name}
        </button>
      ))}
    </div>
  )
}
