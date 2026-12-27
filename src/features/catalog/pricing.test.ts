import { describe, expect, it } from 'vitest'
import { rateOn } from './pricing'

const rates = [
  { variant: 'STANDARD', routeId: null, amount: 10000, currency: 'ARS', validFrom: '2026-12-01' },
  { variant: 'STANDARD', routeId: null, amount: 12000, currency: 'ARS', validFrom: '2026-12-20' },
]

describe('rateOn', () => {
  it('uses the latest rate that started on or before the date', () => {
    expect(rateOn(rates, '2026-12-19')?.amount).toBe(10000)
    expect(rateOn(rates, '2026-12-20')?.amount).toBe(12000)
    expect(rateOn(rates, '2027-01-05')?.amount).toBe(12000)
  })

  it('returns null before the first rate or without rates', () => {
    expect(rateOn(rates, '2026-11-30')).toBeNull()
    expect(rateOn([], '2026-12-19')).toBeNull()
  })

  it('only looks at the rates of the given option', () => {
    const bySize = [
      { variant: 'SMALL', routeId: null, amount: 3000, currency: 'ARS', validFrom: '2026-12-01' },
      { variant: 'LARGE', routeId: null, amount: 9000, currency: 'ARS', validFrom: '2026-12-10' },
    ]
    expect(rateOn(bySize, '2026-12-19', { variant: 'LARGE' })?.amount).toBe(9000)
    expect(rateOn(bySize, '2026-12-19', { variant: 'MEDIUM' })).toBeNull()
    expect(rateOn(bySize, '2026-12-19')).toBeNull()
  })

  it('prefers the price of the route, once it started, over the one of every route', () => {
    const byRoute = [
      ...rates,
      { variant: 'STANDARD', routeId: 7, amount: 5000, currency: 'ARS', validFrom: '2026-12-05' },
    ]
    expect(rateOn(byRoute, '2026-12-04', { routeId: 7 })?.amount).toBe(10000)
    expect(rateOn(byRoute, '2026-12-25', { routeId: 7 })?.amount).toBe(5000)
    expect(rateOn(byRoute, '2026-12-25', { routeId: 8 })?.amount).toBe(12000)
    expect(rateOn(byRoute, '2026-12-25')?.amount).toBe(12000)
  })
})
