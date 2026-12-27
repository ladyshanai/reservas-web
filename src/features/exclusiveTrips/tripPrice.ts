import { rateOn, type OfferingRate } from '../catalog'
import type { TripRoute } from './types'

export interface TripPrice {
  readonly amount: number
  readonly currency: string
  /** It is the lowest one: the final price depends on the route still to choose. */
  readonly isFrom: boolean
}

/** Price of the trip on a date for the chosen route or, until there is one, the lowest of them. */
export function tripPriceOn(
  rates: readonly OfferingRate[],
  isoDate: string,
  routes: readonly TripRoute[],
  chosenRouteId: number | null,
): TripPrice | null {
  if (routes.length === 0 || chosenRouteId !== null) {
    const rate = rateOn(rates, isoDate, { routeId: chosenRouteId })
    return rate && { amount: rate.amount, currency: rate.currency, isFrom: false }
  }
  const prices = routes
    .map(({ id }) => rateOn(rates, isoDate, { routeId: id }))
    .filter((rate) => rate !== null)
    .sort((a, b) => a.amount - b.amount)
  if (prices.length === 0) return null
  const [lowest] = prices
  const isSamePrice = prices.length === routes.length && prices.at(-1)?.amount === lowest.amount
  return { amount: lowest.amount, currency: lowest.currency, isFrom: !isSamePrice }
}
