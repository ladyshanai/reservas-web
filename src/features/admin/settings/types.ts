import type { PaymentDetails, PaymentMethod } from '../../../shared/booking/paymentMethods'
import type { DayOfWeek } from '../../../shared/format/weekdays'
import type { AdminSlot, AffectedBooking } from '../types'

export interface BlockedPeriod {
  readonly id: number
  readonly startDate: string
  readonly endDate: string
  readonly reason: string
  /** Null when the whole company is blocked. */
  readonly offeringId: number | null
  readonly offeringName: string | null
}

export interface BlockedDays {
  readonly startDate: string
  readonly endDate: string
  /** Left out for the whole company. */
  readonly offeringId?: number
}

export interface NewBlockedPeriod extends BlockedDays {
  readonly reason: string
}

/** What customers see on the website to reach the company; null when it is not published. */
export interface CompanyContact {
  readonly whatsapp: string | null
  readonly email: string | null
}

/** Name, colors and logo visitors see; a color is null until the company chooses it. */
export interface CompanyProfile {
  readonly name: string
  readonly primaryColor: string | null
  readonly secondaryColor: string | null
  readonly logoUrl: string | null
}

/** What the company says at the bottom of its website; null: a general text. */
export interface CompanyHome {
  readonly tagline: string | null
  readonly terms: string | null
}

export interface CompanyProfileValues {
  readonly name: string
  readonly primaryColor: string
  readonly secondaryColor: string
}

/** Rules for every booking of the company; the ones of each service are in OfferingBookingRules. */
export interface CompanyBookingRules {
  /** Per phone, and per network. */
  readonly dailyBookingLimit: number
  /** To pay a booking made on the website. */
  readonly paymentMinutes: number
  /** To pay the company directly, or a booking it made. */
  readonly manualPaymentHours: number
  /** Hours before the departure when a customer can no longer cancel; 0: until it leaves. */
  readonly cancellationNoticeHours: number
}

/** One way to pay a booking, as the company set it. */
export interface PaymentMethodSettings extends PaymentDetails {
  readonly method: PaymentMethod
  /** Customers can choose it. */
  readonly enabled: boolean
  /** The company may turn it on. */
  readonly available: boolean
  /** Last change (ISO instant) and who made it; null if it was never touched. */
  readonly updatedAt: string | null
  readonly updatedBy: string | null
}

export interface PaymentMethodValues {
  readonly enabled: boolean
  readonly holder?: string
  readonly alias?: string
  readonly account?: string
  readonly instructions?: string
  /** Only when the texts change. */
  readonly currentPassword?: string
}

/** Where the company goes. Schedules and prices choose from these; it is never deleted, only stopped. */
export interface Route {
  readonly id: number
  readonly name: string
  /** Null in routes from before they had them, until the company completes them. */
  readonly origin: string | null
  readonly destination: string | null
  /** Offered in the trips whose time is agreed with each customer (exclusive). */
  readonly onRequest: boolean
  readonly active: boolean
}

export interface RouteValues {
  readonly name: string
  readonly origin: string
  readonly destination: string
  readonly onRequest: boolean
}

export interface Rate {
  readonly id: number
  /** STANDARD, or the parcel size the base price is for. */
  readonly variant: string
  /** Null for the price of every route without its own. */
  readonly routeId: number | null
  readonly amount: number
  readonly currency: string
  readonly validFrom: string
}

export interface NewRate {
  readonly variant: string
  /** Left out for every route without its own price. */
  readonly routeId?: number
  readonly amount: number
  readonly validFrom: string
}

/** 1 = Monday ... 7 = Sunday (ISO, as the backend). */
export type { DayOfWeek }

/** Weekly rule of an offering. Without departureTime the time is agreed per trip (exclusive). */
export interface Schedule {
  readonly id: number
  readonly dayOfWeek: DayOfWeek
  readonly departureTime: string | null
  readonly routeId: number | null
  /** Name of the route. */
  readonly route: string | null
  /** Null without a limit, or when the departures only carry parcels. */
  readonly capacity: number | null
  readonly active: boolean
}

export interface ScheduleValues {
  readonly departureTime?: string
  readonly routeId?: number
  readonly capacity?: number
}

export interface ScheduleChange {
  readonly schedule: Schedule
  readonly affectedBookings: readonly AffectedBooking[]
}

/** Extra data of a 409: bookings that stop a block, or departures that stop a smaller capacity. */
export interface ConflictDetails {
  readonly bookings: readonly AffectedBooking[]
  readonly slots: readonly AdminSlot[]
}

/** RECONNECT: it stopped working. CLOSING: it is being disconnected. */
export type PaymentAccountStatus = 'CONNECTED' | 'RECONNECT' | 'CLOSING' | 'DISCONNECTED'

/** The account where the company collects online. */
export interface PaymentAccount {
  /** False with the simulated payments: nothing to connect. */
  readonly needed: boolean
  /** Whether the platform lets this company collect online. */
  readonly allowed: boolean
  readonly status: PaymentAccountStatus
  /** Number of the account at Mercado Pago; null while there is none, as the rest. */
  readonly accountId: string | null
  readonly holder: string | null
  /** False for a test account: it moves no real money. */
  readonly live: boolean
  /** ISO instant. */
  readonly connectedAt: string | null
  readonly connectedBy: string | null
  /** Bookings paid in this account that may still have to be refunded. */
  readonly paidBookings: number
}

/** What Mercado Pago gives when the owner of the account accepts. It works once. */
export interface PaymentAccountAnswer {
  readonly code: string
  readonly state: string
}
