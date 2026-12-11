import { SelectField } from '../../../../shared/ui'
import type { Offering } from '../../../catalog'

export interface OfferingSelectProps {
  readonly offerings: readonly Offering[]
  readonly value: number | null
  readonly onChange: (offeringId: number) => void
}

export function OfferingSelect({ offerings, value, onChange }: OfferingSelectProps) {
  return (
    <SelectField
      label="Servicio"
      options={offerings.map((offering) => ({ value: String(offering.id), label: offering.name }))}
      value={value === null ? '' : String(value)}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  )
}
