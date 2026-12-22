import type { CustomerContact } from '../../shared/booking/types'

export interface SearchableBooking {
  readonly bookingCode: string
  readonly customer: Pick<CustomerContact, 'name' | 'phone'>
}

/** Shorter numbers would match almost any phone. */
const MIN_PHONE_DIGITS = 3
const PHONE_TEXT = /^[\d\s()+-]+$/

/** "Pérez" → "perez". */
function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * Finds a booking by customer name (words in any order, without accents), phone or booking code
 * (both with or without spaces and dashes). An empty search matches everything.
 */
export function matchesSearch(booking: SearchableBooking, search: string): boolean {
  const text = simplify(search).trim()
  if (text === '') return true

  const name = simplify(booking.customer.name)
  if (text.split(/\s+/).every((word) => name.includes(word))) return true

  const code = text.replace(/[\s-]/g, '')
  if (code !== '' && booking.bookingCode.toLowerCase().includes(code)) return true

  const digits = text.replace(/\D/g, '')
  return (
    PHONE_TEXT.test(text) &&
    digits.length >= MIN_PHONE_DIGITS &&
    booking.customer.phone.replace(/\D/g, '').includes(digits)
  )
}
