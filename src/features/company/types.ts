import type { PricingMode } from '../catalog'
import type { DayOfWeek } from '../../shared/format/weekdays'

/** What visitors see of the company: brand, contact and catalog (GET /public/companies/{slug}). */
export interface PublicCompany {
  readonly slug: string
  readonly name: string
  readonly logoUrl: string | null
  readonly primaryColor: string | null
  readonly secondaryColor: string | null
  /** Published contact, as the backend stores it (10 digits); null when there is none. */
  readonly whatsapp: string | null
  readonly email: string | null
  readonly offerings: readonly PublicOffering[]
}

export interface PublicOffering {
  readonly code: string
  readonly name: string
  readonly pricingMode: PricingMode
  /** Name of the offering whose departures it uses (parcels), or null. */
  readonly travelsWith: string | null
  /** Price per seat in force today; null when quoted or not set yet. */
  readonly price: PublicPrice | null
  readonly schedules: readonly PublicSchedule[]
}

export interface PublicPrice {
  readonly amount: number
  readonly currency: string
}

export interface PublicSchedule {
  readonly dayOfWeek: DayOfWeek
  /** "HH:mm:ss", or null when the time is agreed per trip. */
  readonly departureTime: string | null
  readonly route: string | null
}
