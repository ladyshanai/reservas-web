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

const AMOUNT_PATTERN = /^\d{1,10}([.,]\d{1,2})?$/

/** True for a positive amount with up to 2 decimals, written with "." or ",". */
export function isValidAmount(value: string): boolean {
  return AMOUNT_PATTERN.test(value.trim()) && parseAmount(value) > 0
}

/** Accepts "15000", "15000.50" or "15000,50". */
export function parseAmount(value: string): number {
  return Number(value.trim().replace(',', '.'))
}
