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

/** Price per seat starting on `validFrom`. */
export interface OfferingRate {
  readonly amount: number
  readonly currency: string
  readonly validFrom: string
}
