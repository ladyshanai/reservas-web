import { screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, vi } from 'vitest'
import type { CalendarDay } from '../shared/booking/calendar'
import type { PaymentOptions } from '../shared/booking/paymentMethods'
import type { BookingKind, BookingSummary, CreatedBooking } from '../shared/booking/types'
import type { CustomerExclusiveTrip, ExclusiveTrip } from '../features/exclusiveTrips'
import type { CustomerParcel, Parcel } from '../features/parcels'
import { API } from './handlers'

/** Public API of the test company (VITE_COMPANY_SLUG=test-company in the test config). */
export const PUBLIC = `${API}/public/companies/test-company`

export const CODE = '33YMZCEX'
/** As the backend stores it: digits only. */
export const PHONE = '2474551234'

export function bookingSummary(overrides: Partial<BookingSummary> = {}): BookingSummary {
  return {
    code: CODE,
    offeringName: 'Puerta a puerta',
    date: '2026-12-14',
    departureTime: '03:00:00',
    route: 'Rojas a Capital',
    seats: 2,
    status: 'CONFIRMED',
    appliedPrice: 30000,
    paymentDueAt: null,
    customer: { name: 'Ana Pérez', phone: PHONE, email: null },
    ...overrides,
  }
}

/** A fixed-price booking just made: it waits for its payment. */
export const PENDING_PAYMENT: Partial<BookingSummary> = {
  status: 'PENDING_PAYMENT',
  /** Always ahead: once it is over, the pages stop offering to pay. */
  get paymentDueAt() {
    return new Date(Date.now() + 3 * 60 * 60_000).toISOString()
  },
}

/** What the backend adds to a booking of a company that only collects online. */
export const ONLINE_ONLY: PaymentOptions = { online: true, transfer: null, cash: null }

export function optionsOf({ status }: BookingSummary): PaymentOptions | null {
  return status === 'PENDING_PAYMENT' ? ONLINE_ONLY : null
}

export function created(
  kind: BookingKind,
  overrides: Partial<BookingSummary> = {},
): CreatedBooking {
  const booking = bookingSummary(overrides)
  return { kind, booking, paymentOptions: optionsOf(booking) }
}

/** Fills "Tus datos" the way a customer would type it. */
export async function fillCustomer(user: UserEvent, email = '') {
  await user.type(screen.getByLabelText('Nombre y apellido'), 'Ana Pérez')
  await user.type(screen.getByLabelText('Teléfono'), '2474 55-1234')
  if (email) {
    await user.type(screen.getByLabelText('Email (opcional)'), email)
  }
}

/** What the forms send as "customer" after fillCustomer: no channel, as the test company sends no messages. */
export const SENT_CUSTOMER = { name: 'Ana Pérez', phone: '2474 55-1234' }

export function parcelFixture(overrides: Partial<Parcel> = {}): Parcel {
  return {
    id: 7,
    bookingId: 70,
    bookingCode: CODE,
    status: 'REQUESTED',
    type: 'SHIPMENT',
    date: '2026-12-14',
    departureTime: '03:00:00',
    routeId: 1,
    route: 'Rojas a Capital',
    originAddress: 'San Martín 123',
    destinationAddress: 'Corrientes 456',
    description: 'Caja con ropa',
    size: 'MEDIUM',
    cashEnvelope: false,
    declaredAmount: null,
    senderName: 'Ana Pérez',
    senderPhone: '2474 111222',
    recipientName: 'Juan Gómez',
    recipientPhone: '11 5555 6666',
    quotedPrice: null,
    photoIds: [],
    ...overrides,
  }
}

/** The same parcel as its customer gets it. */
export function customerParcel(overrides: Partial<CustomerParcel> = {}): CustomerParcel {
  const {
    id: _id,
    bookingId: _bookingId,
    bookingCode: _code,
    photoIds,
    ...parcel
  } = parcelFixture()
  return { ...parcel, photoCount: photoIds.length, ...overrides }
}

export function customerTrip(
  overrides: Partial<CustomerExclusiveTrip> = {},
): CustomerExclusiveTrip {
  const { id: _id, bookingId: _bookingId, bookingCode: _code, ...trip } = tripFixture()
  return { ...trip, ...overrides }
}

export function tripFixture(overrides: Partial<ExclusiveTrip> = {}): ExclusiveTrip {
  return {
    id: 5,
    bookingId: 50,
    bookingCode: CODE,
    status: 'CONFIRMED',
    date: '2026-12-15',
    requestedTime: '08:30:00',
    agreedTime: null,
    route: 'Ida a Capital',
    originAddress: 'San Martín 123',
    destinationAddress: 'Ezeiza',
    passengers: 2,
    flightCode: null,
    quotedPrice: 90000,
    ...overrides,
  }
}

/**
 * The booking calendars open on today's month: these tests live on Thursday 10 December 2026.
 * Only Date is faked, so user events and requests keep their real timers (setup.ts restores it).
 */
export function freezeToday() {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 10, 12))
}

/** Calendar days as the backend sends them. */
export function calendarDays(available: string[], full: string[] = []): CalendarDay[] {
  return [
    ...available.map((date) => ({ date, status: 'AVAILABLE' as const })),
    ...full.map((date) => ({ date, status: 'FULL' as const })),
  ].sort((a, b) => a.date.localeCompare(b.date))
}

/** Taps a day with room, e.g. "lunes 14 de diciembre". */
export async function chooseDay(user: UserEvent, day: string) {
  await user.click(await screen.findByRole('button', { name: `${day}, disponible` }))
}

/** Goes to the next step of a booking, which is the one with that title. */
export async function nextStep(user: UserEvent, title: string) {
  await user.click(screen.getByRole('button', { name: 'Continuar' }))
  const heading = await screen.findByRole('heading', { level: 1, name: title })
  // As a new page would: whoever cannot see the change lands on its title.
  await waitFor(() => expect(heading).toHaveFocus())
}
