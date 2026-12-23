import type { Rate } from './types'

export interface RateTimeline {
  /** In force today: the newest one that already started. */
  readonly current: Rate | null
  /** Not started yet, the nearest first. */
  readonly upcoming: readonly Rate[]
}

export type RateState = 'upcoming' | 'current' | 'past'

/** Prices of every variant, the newest first, with what each one is today. */
export function rateHistory(
  rates: readonly Rate[],
  today: string,
): { readonly rate: Rate; readonly state: RateState }[] {
  const variants = [...new Set(rates.map(({ variant }) => variant))]
  const currentIds = new Set(
    variants.map(
      (variant) =>
        rateTimeline(
          rates.filter((rate) => rate.variant === variant),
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

/** Splits the prices of one variant (no two start on the same day) by what they are today. */
export function rateTimeline(rates: readonly Rate[], today: string): RateTimeline {
  const newestFirst = [...rates].sort((a, b) => b.validFrom.localeCompare(a.validFrom))
  const [current = null] = newestFirst.filter((rate) => rate.validFrom <= today)
  return {
    current,
    upcoming: newestFirst.filter((rate) => rate.validFrom > today).reverse(),
  }
}
