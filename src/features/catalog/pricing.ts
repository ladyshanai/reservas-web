import { STANDARD_VARIANT } from './offeringCodes'
import type { OfferingRate } from './types'

/**
 * Rate of an option in force on a date: the latest one that started on or before that day
 * (same rule the backend applies when booking). Null when there is none.
 */
export function rateOn(
  rates: readonly OfferingRate[],
  isoDate: string,
  variant: string = STANDARD_VARIANT,
): OfferingRate | null {
  let inForce: OfferingRate | null = null
  for (const rate of rates) {
    // ISO dates compare correctly as strings.
    if (
      rate.variant === variant &&
      rate.validFrom <= isoDate &&
      (!inForce || rate.validFrom > inForce.validFrom)
    ) {
      inForce = rate
    }
  }
  return inForce
}
