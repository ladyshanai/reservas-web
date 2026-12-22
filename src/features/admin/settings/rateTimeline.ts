import type { Rate } from './types'

export interface RateTimeline {
  /** In force today: the newest one that already started. */
  readonly current: Rate | null
  /** Not started yet, the nearest first. */
  readonly upcoming: readonly Rate[]
  /** Already replaced, the newest first. */
  readonly past: readonly Rate[]
}

/** Splits the prices of one variant (no two start on the same day) by what they are today. */
export function rateTimeline(rates: readonly Rate[], today: string): RateTimeline {
  const newestFirst = [...rates].sort((a, b) => b.validFrom.localeCompare(a.validFrom))
  const [current = null, ...past] = newestFirst.filter((rate) => rate.validFrom <= today)
  return {
    current,
    upcoming: newestFirst.filter((rate) => rate.validFrom > today).reverse(),
    past,
  }
}
