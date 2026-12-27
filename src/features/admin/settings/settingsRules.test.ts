import { describe, expect, it } from 'vitest'
import { countDays, periodLabel } from './blockedPeriod'
import { rateHistory, rateTimeline } from './rateTimeline'
import { adminOfferings } from '../../../test/handlers'
import { pricedRoutes } from './routeOptions'
import { groupByWeekday } from './scheduleGroups'
import type { DayOfWeek, Rate, Route, Schedule } from './types'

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
    routeId: null,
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

describe('pricedRoutes', () => {
  const route = (id: number, changes: Partial<Route> = {}): Route => ({
    id,
    name: `Recorrido ${id}`,
    origin: 'Rojas',
    destination: 'Capital',
    onRequest: false,
    active: true,
    ...changes,
  })
  const [parcels, doorToDoor, exclusive] = adminOfferings()
  const routes = [route(1), route(2, { onRequest: true }), route(3, { active: false })]

  it('offers each service the routes it sells', () => {
    const idsFor = (found: Route[]) => found.map(({ id }) => id)

    expect(idsFor(pricedRoutes(exclusive, routes, []))).toEqual([2])
    expect(idsFor(pricedRoutes(doorToDoor, routes, []))).toEqual([1])
    expect(idsFor(pricedRoutes(parcels, routes, [{ routeId: 2 } as Schedule]))).toEqual([1, 2])
  })
})

describe('groupByWeekday', () => {
  const schedule = (id: number, dayOfWeek: DayOfWeek, departureTime: string | null): Schedule => ({
    id,
    dayOfWeek,
    departureTime,
    routeId: null,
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
