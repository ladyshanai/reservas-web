import { classNames } from '../../../../shared/ui/classNames'
import type { Offering } from '../../../catalog'

export interface OfferingSelectProps {
  readonly offerings: readonly Offering[]
  readonly value: number
  readonly onChange: (offeringId: number) => void
}

/** Which service the tab is about: every option in sight, one press to change. */
export function OfferingSelect({ offerings, value, onChange }: OfferingSelectProps) {
  return (
    <div role="group" aria-label="Servicio" className="flex flex-wrap gap-2">
      {offerings.map((offering) => (
        <button
          key={offering.id}
          type="button"
          aria-pressed={offering.id === value}
          onClick={() => onChange(offering.id)}
          className={classNames(
            'focus-ring min-h-11 rounded-lg border px-4 text-sm font-medium transition-colors',
            offering.id === value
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
