import { describe, expect, it } from 'vitest'
import { bookingMonths } from './calendar'

describe('months of a booking calendar', () => {
  it('ends in the month of the last day the company takes', () => {
    expect(bookingMonths('2026-12-10', 7)).toEqual({ first: '2026-12-01', last: '2026-12-01' })
    expect(bookingMonths('2026-12-10', 30)).toEqual({ first: '2026-12-01', last: '2027-01-01' })
  })

  it('goes as far as any company can while the limit is not known', () => {
    expect(bookingMonths('2026-12-10').last).toBe('2027-03-01')
  })
})
