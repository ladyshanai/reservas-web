import { describe, expect, it } from 'vitest'
import {
  addDays,
  formatLongDate,
  formatShortDate,
  formatTime,
  formatWeekdayDate,
  parseIsoDate,
  toIsoDate,
} from './dates'
import { formatMoney } from './money'
import { maskPhone, toNationalPhone } from './phone'

describe('dates', () => {
  it('round-trips calendar dates without shifting the day', () => {
    expect(toIsoDate(parseIsoDate('2026-12-14'))).toBe('2026-12-14')
  })

  it('adds days across month boundaries', () => {
    expect(toIsoDate(addDays(parseIsoDate('2026-12-30'), 3))).toBe('2027-01-02')
  })

  it('formats dates and times in Spanish', () => {
    expect(formatLongDate('2026-12-14')).toBe('lunes 14 de diciembre')
    expect(formatTime('03:00:00')).toBe('03:00')
  })

  it('shows dates as DD/MM/YYYY', () => {
    expect(formatShortDate('2026-01-05')).toBe('05/01/2026')
    expect(formatWeekdayDate('2026-12-14')).toBe('lunes 14/12/2026')
  })
})

describe('formatMoney', () => {
  it('formats Argentine pesos', () => {
    expect(formatMoney(15000)).toMatch(/^\$\s?15\.000$/)
  })
})

describe('maskPhone', () => {
  it('shows only the last 4 digits', () => {
    expect(maskPhone('2474 55-1234')).toBe('••••1234')
  })
})

describe('toNationalPhone', () => {
  it.each([
    '2475408616',
    '2475 40-8616',
    '(2475) 40-8616',
    '02475 15 408616',
    '+54 9 2475 408616',
    '+54 2475 408616',
    '5492475408616',
    '0054 9 2475 408616',
    '+54 9 2475 15 408616',
  ])('reads "%s" as the same mobile', (typed) => {
    expect(toNationalPhone(typed)).toBe('2475408616')
  })

  it('knows the area codes of 2 and 3 digits', () => {
    expect(toNationalPhone('011 15 5555-0000')).toBe('1155550000')
    expect(toNationalPhone('0351 15 123 4567')).toBe('3511234567')
    expect(toNationalPhone('2475 151234')).toBe('2475151234')
  })

  it.each(['', '408616', '15 408616', 'abc2475408616', '+598 99 123 456', '9999999999'])(
    'rejects "%s"',
    (typed) => {
      expect(toNationalPhone(typed)).toBeNull()
    },
  )
})
