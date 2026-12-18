export type PricingMode = 'FIXED' | 'QUOTED'

export interface Offering {
  readonly id: number
  readonly code: string
  readonly name: string
  readonly pricingMode: PricingMode
}

/** A departure that can still be booked. */
export interface Slot {
  readonly id: number
  /** "YYYY-MM-DD" */
  readonly date: string
  /** "HH:mm:ss" */
  readonly departureTime: string
  readonly route: string
  readonly freeSeats: number
}

/**
 * Price starting on `validFrom`, for one option of the offering: STANDARD, or a parcel size
 * (where it is a base price, the company quotes each parcel).
 */
export interface OfferingRate {
  readonly variant: string
  readonly amount: number
  readonly currency: string
  readonly validFrom: string
}
