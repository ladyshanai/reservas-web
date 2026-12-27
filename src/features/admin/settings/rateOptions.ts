import { OFFERING_CODES, STANDARD_VARIANT, priceUnit, type Offering } from '../../catalog'
import { PARCEL_SIZE_LABELS } from '../../parcels'

export interface RateOption {
  readonly variant: string
  /** Null when the service has a single price. */
  readonly label: string | null
}

const SINGLE_PRICE: readonly RateOption[] = [{ variant: STANDARD_VARIANT, label: null }]

const PARCEL_SIZES: readonly RateOption[] = Object.entries(PARCEL_SIZE_LABELS).map(
  ([variant, label]) => ({ variant, label }),
)

/** What a service is priced by: one price, or one per parcel size (same rule as the backend). */
export function rateOptionsFor(offering: Offering): readonly RateOption[] {
  return offering.code === OFFERING_CODES.PARCEL ? PARCEL_SIZES : SINGLE_PRICE
}

/** "Precio por persona", "Precio por vehículo" or, for quoted services, "Precio base". */
export function amountLabelFor(offering: Offering): string {
  const unit = priceUnit(offering.code)
  return offering.pricingMode === 'FIXED' && unit ? `Precio ${unit}` : 'Precio base'
}
