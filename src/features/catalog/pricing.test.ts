import { describe, expect, it } from 'vitest'
import { rateOn } from './pricing'

const rates = [
  { variant: 'STANDARD', amount: 10000, currency: 'ARS', validFrom: '2026-12-01' },
  { variant: 'STANDARD', amount: 12000, currency: 'ARS', validFrom: '2026-12-20' },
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
      { variant: 'SMALL', amount: 3000, currency: 'ARS', validFrom: '2026-12-01' },
      { variant: 'LARGE', amount: 9000, currency: 'ARS', validFrom: '2026-12-10' },
    ]
    expect(rateOn(bySize, '2026-12-19', 'LARGE')?.amount).toBe(9000)
    expect(rateOn(bySize, '2026-12-19', 'MEDIUM')).toBeNull()
    expect(rateOn(bySize, '2026-12-19')).toBeNull()
  })
})
