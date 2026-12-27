import type { PricingMode } from '../catalog'
import type { PaymentMethod } from '../../shared/booking/paymentMethods'
import type { ContactChannel } from '../../shared/booking/types'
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
  /** A phrase of the company, for the footer; null: a general text goes instead. */
  readonly tagline: string | null
  /** Its own conditions, in plain text with line breaks. */
  readonly terms: string | null
  /** How long before the departure a confirmed booking can no longer be cancelled by its customer; 0: until it leaves. */
  readonly cancellationNoticeHours: number
  /** How fixed-price bookings can be paid; never empty. */
  readonly paymentMethods: readonly PaymentMethod[]
  /** Messages the company really sends by itself; empty when none: then no screen says that one was sent. */
  readonly messageChannels: readonly ContactChannel[]
  readonly offerings: readonly PublicOffering[]
}

export interface PublicOffering {
  readonly code: string
  readonly name: string
  /** Null while the company did not write one. */
  readonly description: string | null
  readonly pricingMode: PricingMode
  /** Name of the offering whose departures it uses (parcels), or null if it has its own. */
  readonly travelsWith: string | null
  /** How many days ahead it can be booked. */
  readonly windowDays: number
  /** Most seats in one booking, for services with seats. */
  readonly maxSeats: number
  /** The lowest one in force today; null when not set yet. */
  readonly price: PublicPrice | null
  /** Other options or routes cost more. */
  readonly priceVaries: boolean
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
