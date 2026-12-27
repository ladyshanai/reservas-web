import {
  OFFERING_CODES,
  rateOn,
  useOfferingRates,
  useOfferingsWithCode,
  type Departure,
} from '../../catalog'
import type { ParcelSize } from '../types'

/**
 * Base price per size that the company loaded: a reference, each parcel is still quoted.
 * `priceOn` answers null while loading or when that size has no price.
 */
export function useParcelBasePrices() {
  const offerings = useOfferingsWithCode(OFFERING_CODES.PARCEL)
  const rates = useOfferingRates(offerings.data?.[0]?.id ?? null)
  return {
    priceOn: ({ date, routeId }: Departure, size: ParcelSize): number | null =>
      rates.data ? (rateOn(rates.data, date, { variant: size, routeId })?.amount ?? null) : null,
  }
}
