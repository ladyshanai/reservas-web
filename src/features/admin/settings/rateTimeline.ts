import type { Rate } from './types'

export interface RateTimeline {
  /** In force today: the newest one that already started. */
  readonly current: Rate | null
  /** Not started yet, the nearest first. */
  readonly upcoming: readonly Rate[]
}

export type RateState = 'upcoming' | 'current' | 'past'

/** Two prices with the same key replace one another; the others live together. */
function keyOf({ variant, routeId }: Rate): string {
  return `${variant}|${routeId ?? ''}`
}

/** Prices of every variant and route, the newest first, with what each one is today. */
export function rateHistory(
  rates: readonly Rate[],
  today: string,
): { readonly rate: Rate; readonly state: RateState }[] {
  const keys = [...new Set(rates.map(keyOf))]
  const currentIds = new Set(
    keys.map(
      (key) =>
        rateTimeline(
          rates.filter((rate) => keyOf(rate) === key),
          today,
        ).current?.id,
    ),
  )
  const stateOf = (rate: Rate): RateState => {
    if (rate.validFrom > today) return 'upcoming'
    return currentIds.has(rate.id) ? 'current' : 'past'
  }
  return [...rates]
    .sort((a, b) => b.validFrom.localeCompare(a.validFrom))
    .map((rate) => ({ rate, state: stateOf(rate) }))
}

/** Splits the prices of one variant and route (no two start on the same day) by what they are today. */
export function rateTimeline(rates: readonly Rate[], today: string): RateTimeline {
  const newestFirst = [...rates].sort((a, b) => b.validFrom.localeCompare(a.validFrom))
  const [current = null] = newestFirst.filter((rate) => rate.validFrom <= today)
  return {
    current,
    upcoming: newestFirst.filter((rate) => rate.validFrom > today).reverse(),
  }
}
