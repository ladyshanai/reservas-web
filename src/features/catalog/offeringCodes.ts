/** Codes of the offerings this app knows how to book (module data in the backend, see V2). */
export const OFFERING_CODES = {
  DOOR_TO_DOOR: 'DOOR_TO_DOOR',
  PARCEL: 'PARCEL',
  EXCLUSIVE: 'EXCLUSIVE',
} as const

/** Rate option of offerings that have a single price (parcels have one per size). */
export const STANDARD_VARIANT = 'STANDARD'

const PRICE_UNITS: Readonly<Record<string, string>> = {
  [OFFERING_CODES.DOOR_TO_DOOR]: 'por persona',
  [OFFERING_CODES.EXCLUSIVE]: 'por vehículo',
}

/** What a fixed price is charged for ("por persona", "por vehículo"), or null when it does not apply. */
export function priceUnit(offeringCode: string): string | null {
  return PRICE_UNITS[offeringCode] ?? null
}
