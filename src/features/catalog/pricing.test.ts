import { describe, expect, it } from 'vitest'
import { rateOn } from './pricing'

const rates = [
  { amount: 10000, currency: 'ARS', validFrom: '2026-12-01' },
  { amount: 12000, currency: 'ARS', validFrom: '2026-12-20' },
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
})
