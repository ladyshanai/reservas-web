import { describe, expect, it } from 'vitest'
import { matchesSearch } from './bookingSearch'

const booking = {
  bookingCode: '33YMZCEX',
  customer: { name: 'Ana María Pérez', phone: '+54 2474 11-1222' },
}

describe('matchesSearch', () => {
  it.each([
    ['nothing typed', '  '],
    ['the name without accents', 'perez'],
    ['the words in any order', 'Pérez  ana'],
    ['the code as it is shown', '33YM ZCEX'],
    ['part of the code in lower case', '33ym'],
    ['the phone with other spaces', '2474 111222'],
    ['the end of the phone', '111-222'],
  ])('finds it by %s', (_case, search) => {
    expect(matchesSearch(booking, search)).toBe(true)
  })

  it.each([
    ['another name', 'Gómez'],
    ['only one of the words', 'Ana Gómez'],
    ['another phone', '2474 999'],
    ['too few digits of the phone', '24'],
    ['symbols alone', '-'],
  ])('does not find it by %s', (_case, search) => {
    expect(matchesSearch(booking, search)).toBe(false)
  })
})
