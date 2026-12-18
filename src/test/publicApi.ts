import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import type { BookingKind, BookingSummary, CreatedBooking } from '../shared/booking/types'
import type { ExclusiveTrip } from '../features/exclusiveTrips'
import type { Parcel } from '../features/parcels'
import { API } from './handlers'

/** Public API of the test company (VITE_COMPANY_SLUG=test-company in the test config). */
export const PUBLIC = `${API}/public/companies/test-company`

export const CODE = '33YMZCEX'
/** As the backend stores it: digits only. */
export const PHONE = '2474551234'

export function bookingSummary(overrides: Partial<BookingSummary> = {}): BookingSummary {
  return {
    id: 100,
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
  paymentDueAt: '2026-12-12T23:30:00Z',
}

export function created(
  kind: BookingKind,
  overrides: Partial<BookingSummary> = {},
): CreatedBooking {
  return { kind, booking: bookingSummary(overrides) }
}

/** Fills "Tus datos" the way a customer would type it. */
export async function fillCustomer(user: UserEvent, email = '') {
  await user.type(screen.getByLabelText('Nombre y apellido'), 'Ana Pérez')
  await user.type(screen.getByLabelText('Teléfono'), '2474 55-1234')
  if (email) {
    await user.type(screen.getByLabelText('Email (opcional)'), email)
  }
}

/** What the forms send as "customer" after fillCustomer. */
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

export function tripFixture(overrides: Partial<ExclusiveTrip> = {}): ExclusiveTrip {
  return {
    id: 5,
    bookingId: 50,
    bookingCode: CODE,
    status: 'CONFIRMED',
    date: '2026-12-15',
    requestedTime: '08:30:00',
    agreedTime: null,
    direction: 'OUTBOUND',
    originAddress: 'San Martín 123',
    destinationAddress: 'Ezeiza',
    passengers: 2,
    flightCode: null,
    quotedPrice: 90000,
    ...overrides,
  }
}
