import { apiRequest } from '../../../shared/api'
import type { DateRange } from '../../../shared/booking/calendar'
import type { AccessCode, PaymentStatus } from '../../../shared/booking/types'
import type { RequestIdentity } from '../../../shared/booking/useBookingRequest'
import type { NewDoorToDoorBooking } from '../../bookings'
import type {
  AdminOffering,
  AdminExclusiveTrip,
  AdminParcel,
  AdminParcelStatus,
  AdminTripStatus,
  Agenda,
  BookedDay,
  DoorToDoorBooking,
  ManualBooking,
  ManualPaymentMethod,
  ParcelPage,
  ParcelSearch,
  SlotCancellation,
} from '../types'

const BASE = '/admin'

// ---------------------------------------------------------------- door to door and departures

/** Door-to-door bookings of one day; without status, all of them. */
export function getDoorToDoorBookings(
  date: string,
  signal?: AbortSignal,
): Promise<DoorToDoorBooking[]> {
  const query = new URLSearchParams({ date })
  return apiRequest<DoorToDoorBooking[]>(`${BASE}/door-to-door-bookings?${query}`, { signal })
}

/** The company books for a customer: same rules as the web, more time to pay. */
export function createManualBooking(
  booking: NewDoorToDoorBooking,
  identity?: RequestIdentity,
): Promise<ManualBooking> {
  return apiRequest<ManualBooking>(`${BASE}/door-to-door-bookings`, {
    method: 'POST',
    body: booking,
    // The session of the admin is proof enough: the retry secret is only for customers.
    idempotencyKey: identity?.idempotencyKey,
  })
}

/** Frees its seats; the backend refuses it once the departure has left. */
export function cancelDoorToDoorBooking(bookingId: number): Promise<DoorToDoorBooking> {
  return apiRequest<DoorToDoorBooking>(`${BASE}/door-to-door-bookings/${bookingId}`, {
    method: 'PATCH',
    body: { status: 'CANCELLED' },
  })
}

/** The customer paid the company directly: always the whole price, so no amount is sent. */
export function recordPayment(bookingId: number, method: ManualPaymentMethod): Promise<unknown> {
  return apiRequest<unknown>(`${BASE}/bookings/${bookingId}/payments`, {
    method: 'POST',
    body: { method },
  })
}

/** Gives the whole online payment back. The status does not change yet if Mercado Pago takes its time. */
export function refundPayment(
  bookingId: number,
): Promise<{ readonly paymentStatus: PaymentStatus }> {
  return apiRequest(`${BASE}/bookings/${bookingId}/refunds`, { method: 'POST' })
}

/** A code to dictate to the customer; revokePrevious ends every access given until now. */
export function issueAccessCode(bookingId: number, revokePrevious: boolean): Promise<AccessCode> {
  return apiRequest<AccessCode>(`${BASE}/bookings/${bookingId}/access-codes`, {
    method: 'POST',
    body: { revokePrevious },
  })
}

/** Days with bookings between two dates, both included; past days too. */
export function getBookedDays({ from, to }: DateRange, signal?: AbortSignal): Promise<BookedDay[]> {
  const query = new URLSearchParams({ from, to })
  return apiRequest<BookedDay[]>(`${BASE}/door-to-door-bookings/days?${query}`, { signal })
}

export function getAgenda(date: string, signal?: AbortSignal): Promise<Agenda> {
  return apiRequest<Agenda>(`${BASE}/agenda?${new URLSearchParams({ date })}`, { signal })
}

/** "No recibir más paquetes" on a departure. */
export function closeParcelIntake(slotId: number): Promise<unknown> {
  return apiRequest<unknown>(`${BASE}/slots/${slotId}/parcel-closure`, { method: 'PUT' })
}

export function reopenParcelIntake(slotId: number): Promise<unknown> {
  return apiRequest<unknown>(`${BASE}/slots/${slotId}/parcel-closure`, { method: 'DELETE' })
}

export function cancelSlot(slotId: number): Promise<SlotCancellation> {
  return apiRequest<SlotCancellation>(`${BASE}/slots/${slotId}`, {
    method: 'PATCH',
    body: { status: 'CANCELLED' },
  })
}

// ---------------------------------------------------------------- parcels

/** POST although it only reads: names and phones go in the body, never in the URL. */
export function searchParcels(search: ParcelSearch, signal?: AbortSignal): Promise<ParcelPage> {
  return apiRequest<ParcelPage>(`${BASE}/parcel-searches`, {
    method: 'POST',
    body: search,
    signal,
  })
}

export function getAdminParcel(parcelId: number): Promise<AdminParcel> {
  return apiRequest<AdminParcel>(`${BASE}/parcels/${parcelId}`)
}

export function quoteParcel(parcelId: number, price: number): Promise<AdminParcel> {
  return apiRequest<AdminParcel>(`${BASE}/parcels/${parcelId}/quote`, {
    method: 'PUT',
    body: { price },
  })
}

export function changeParcelStatus(
  parcelId: number,
  status: AdminParcelStatus,
): Promise<AdminParcel> {
  return apiRequest<AdminParcel>(`${BASE}/parcels/${parcelId}`, {
    method: 'PATCH',
    body: { status },
  })
}

// ---------------------------------------------------------------- exclusive trips

/** Every trip, in any status: the page counts and filters them. */
export function getAdminExclusiveTrips(signal?: AbortSignal): Promise<AdminExclusiveTrip[]> {
  return apiRequest<AdminExclusiveTrip[]>(`${BASE}/exclusive-trips`, { signal })
}

export function getAdminExclusiveTrip(tripId: number): Promise<AdminExclusiveTrip> {
  return apiRequest<AdminExclusiveTrip>(`${BASE}/exclusive-trips/${tripId}`)
}

export function changeExclusiveTripStatus(
  tripId: number,
  status: AdminTripStatus,
): Promise<AdminExclusiveTrip> {
  return apiRequest<AdminExclusiveTrip>(`${BASE}/exclusive-trips/${tripId}`, {
    method: 'PATCH',
    body: { status },
  })
}

/** Every service of the company, with its state and what it has to finish. */
export function getAdminOfferings(signal?: AbortSignal): Promise<AdminOffering[]> {
  return apiRequest<AdminOffering[]>('/admin/offerings', { signal })
}
