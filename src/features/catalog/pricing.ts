import type { OfferingRate } from './types'

/**
 * Rate in force on a date: the latest one that started on or before that day
 * (same rule the backend applies when booking). Null when there is none.
 */
export function rateOn(rates: readonly OfferingRate[], isoDate: string): OfferingRate | null {
  let inForce: OfferingRate | null = null
  for (const rate of rates) {
    // ISO dates compare correctly as strings.
    if (rate.validFrom <= isoDate && (!inForce || rate.validFrom > inForce.validFrom)) {
      inForce = rate
    }
  }
  return inForce
}
