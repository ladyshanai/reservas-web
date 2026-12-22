import { z } from 'zod'

// Same rules as the backend request DTOs.
const FLIGHT_CODE_PATTERN = /^[A-Za-z0-9]{2,8}$/

/** Required trimmed text with the backend's length limit. */
export function requiredText(message: string, max: number) {
  return z.string().trim().min(1, message).max(max, `Admite hasta ${max} caracteres`)
}

/** Empty, or a flight code such as "AR1234". */
export const optionalFlightCode = z.union([
  z.literal(''),
  z.string().trim().regex(FLIGHT_CODE_PATTERN, 'El código de vuelo no es válido'),
])

/** "15000", "15000.50" or "15000,50". */
const PLAIN_AMOUNT = /^\d{1,10}([.,]\d{1,2})?$/
/** As amounts are shown in Argentina: "15.000", "1.250.000,50". */
const GROUPED_AMOUNT = /^[1-9]\d{0,2}(\.\d{3}){1,3}(,\d{1,2})?$/
/** Up to 10 whole digits, as the backend stores them. */
const AMOUNT_LIMIT = 1e10

/** True for a positive amount with up to 2 decimals. */
export function isValidAmount(value: string): boolean {
  const text = value.trim()
  if (!PLAIN_AMOUNT.test(text) && !GROUPED_AMOUNT.test(text)) return false
  const amount = parseAmount(text)
  return amount > 0 && amount < AMOUNT_LIMIT
}

/** Reads any of the forms above: a dot followed by 3 digits separates thousands. */
export function parseAmount(value: string): number {
  const text = value.trim()
  const ungrouped = GROUPED_AMOUNT.test(text) ? text.replaceAll('.', '') : text
  return Number(ungrouped.replace(',', '.'))
}
