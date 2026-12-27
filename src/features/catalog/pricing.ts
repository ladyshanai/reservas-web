import { STANDARD_VARIANT } from './offeringCodes'
import type { OfferingRate } from './types'

export interface PricedOption {
  readonly variant?: string
  /** Left out or null for a trip without a route. */
  readonly routeId?: number | null
}

/**
 * Rate in force on a date for an option: the one of its route or, if it has none, the one of every
 * route (same rule the backend applies when booking). Null when there is none.
 */
export function rateOn(
  rates: readonly OfferingRate[],
  isoDate: string,
  { variant = STANDARD_VARIANT, routeId = null }: PricedOption = {},
): OfferingRate | null {
  const inForceFor = (route: number | null) =>
    latestOn(
      rates.filter((rate) => rate.variant === variant && rate.routeId === route),
      isoDate,
    )
  return (routeId === null ? null : inForceFor(routeId)) ?? inForceFor(null)
}

/** The latest one that started on or before that day. */
function latestOn(rates: readonly OfferingRate[], isoDate: string): OfferingRate | null {
  let inForce: OfferingRate | null = null
  for (const rate of rates) {
    // ISO dates compare correctly as strings.
    if (rate.validFrom <= isoDate && (!inForce || rate.validFrom > inForce.validFrom)) {
      inForce = rate
    }
  }
  return inForce
}
