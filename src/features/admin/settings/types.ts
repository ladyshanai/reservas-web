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

export interface Rate {
  readonly id: number
  /** STANDARD, or the parcel size the base price is for. */
  readonly variant: string
  readonly amount: number
  readonly currency: string
  readonly validFrom: string
}

/** 1 = Monday ... 7 = Sunday (ISO, as the backend). */
export type { DayOfWeek }

/** Weekly rule of an offering. Without departureTime the time is agreed per trip (exclusive). */
export interface Schedule {
  readonly id: number
  readonly dayOfWeek: DayOfWeek
  readonly departureTime: string | null
  readonly route: string | null
  readonly capacity: number | null
  readonly active: boolean
}

export interface ScheduleValues {
  readonly departureTime?: string
  readonly route?: string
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
