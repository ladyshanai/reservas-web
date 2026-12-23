import { describe, expect, it } from 'vitest'
import { countDays, periodLabel } from './blockedPeriod'
import { rateHistory, rateTimeline } from './rateTimeline'
import { groupByWeekday } from './scheduleGroups'
import type { DayOfWeek, Rate, Schedule } from './types'

describe('blocked period', () => {
  it('counts both ends, also across months', () => {
    expect(countDays({ startDate: '2026-12-30', endDate: '2027-01-02' })).toBe(4)
  })

  it('names one day or the whole range', () => {
    expect(periodLabel({ startDate: '2099-01-05', endDate: '2099-01-05' })).toBe('lunes 05/01/2099')
    expect(periodLabel({ startDate: '2099-01-05', endDate: '2099-01-09' })).toBe(
      'Del 05/01/2099 al 09/01/2099 (5 días)',
    )
  })
})

describe('rateTimeline', () => {
  const rate = (id: number, validFrom: string): Rate => ({
    id,
    variant: 'STANDARD',
    amount: id * 1000,
    currency: 'ARS',
    validFrom,
  })

  it('tells apart the price in force, the next ones and the old ones', () => {
    const timeline = rateTimeline(
      [
        rate(5, '2027-03-01'),
        rate(4, '2027-01-01'),
        rate(3, '2026-12-21'),
        rate(2, '2026-06-01'),
        rate(1, '2026-01-01'),
      ],
      '2026-12-21',
    )

    expect(timeline.current?.id).toBe(3)
    expect(timeline.upcoming.map(({ id }) => id)).toEqual([4, 5])
  })

  it('says what each price is in the history, per variant', () => {
    const history = rateHistory(
      [
        rate(1, '2026-01-01'),
        rate(2, '2026-06-01'),
        rate(3, '2027-01-01'),
        { ...rate(4, '2026-02-01'), variant: 'SMALL' },
      ],
      '2026-12-21',
    )

    expect(history.map(({ rate: { id }, state }) => [id, state])).toEqual([
      [3, 'upcoming'],
      [2, 'current'],
      [4, 'current'],
      [1, 'past'],
    ])
  })

  it('has no price in force before the first one starts', () => {
    expect(rateTimeline([rate(1, '2027-01-01')], '2026-12-21').current).toBeNull()
  })
})

describe('groupByWeekday', () => {
  const schedule = (id: number, dayOfWeek: DayOfWeek, departureTime: string | null): Schedule => ({
    id,
    dayOfWeek,
    departureTime,
    route: null,
    capacity: 4,
    active: true,
  })

  it('goes from Monday to Sunday, by time, without the empty days', () => {
    const groups = groupByWeekday([
      schedule(1, 7, '03:00:00'),
      schedule(2, 1, '16:00:00'),
      schedule(3, 1, '03:00:00'),
    ])

    expect(groups.map(({ day, schedules }) => [day, schedules.map(({ id }) => id)])).toEqual([
      [1, [3, 2]],
      [7, [1]],
    ])
  })
})
