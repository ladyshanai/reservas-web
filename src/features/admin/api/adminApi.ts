import { apiRequest } from '../../../shared/api'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import type {
  AdminExclusiveTrip,
  AdminParcel,
  AdminParcelStatus,
  AdminTripStatus,
  Agenda,
  DoorToDoorBooking,
  SlotCancellation,
} from '../types'

const BASE = '/admin'

function statusQuery(status: BookingStatus | null): string {
  return status ? `?${new URLSearchParams({ status })}` : ''
}

// ---------------------------------------------------------------- door to door and departures

/** Door-to-door bookings of one day; without status, all of them. */
export function getDoorToDoorBookings(
  date: string,
  status: BookingStatus | null,
  signal?: AbortSignal,
): Promise<DoorToDoorBooking[]> {
  const query = new URLSearchParams({ date })
  if (status) query.set('status', status)
  return apiRequest<DoorToDoorBooking[]>(`${BASE}/door-to-door-bookings?${query}`, { signal })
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

export function getAdminParcels(
  status: BookingStatus | null,
  signal?: AbortSignal,
): Promise<AdminParcel[]> {
  return apiRequest<AdminParcel[]>(`${BASE}/parcels${statusQuery(status)}`, { signal })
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

export function getAdminExclusiveTrips(
  status: BookingStatus | null,
  signal?: AbortSignal,
): Promise<AdminExclusiveTrip[]> {
  return apiRequest<AdminExclusiveTrip[]>(`${BASE}/exclusive-trips${statusQuery(status)}`, {
    signal,
  })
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
