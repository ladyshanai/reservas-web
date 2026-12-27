import { ApiError, apiRequest, publicPath } from '../../../shared/api'
import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import type { AccessCode, PublicBooking } from '../../../shared/booking/types'
import type { CustomerBooking, FoundBooking } from '../types'

// The browser proves it may manage a booking with a cookie the scripts cannot read: nothing here handles it.

function bookingPath(code: string, path = ''): string {
  return publicPath(`/bookings/${encodeURIComponent(code)}${path}`)
}

/** Bookings this browser may manage. */
export function getMyBookings(signal?: AbortSignal): Promise<PublicBooking[]> {
  return apiRequest<PublicBooking[]>(publicPath('/bookings'), { signal })
}

/** The whole booking if this browser may manage it; otherwise, what its code shows to anyone. */
export async function findBooking(code: string, signal?: AbortSignal): Promise<FoundBooking> {
  try {
    return {
      access: 'FULL',
      booking: await apiRequest<CustomerBooking>(bookingPath(code), { signal }),
    }
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error
  }
  const booking = await apiRequest<PublicBooking>(publicPath('/booking-lookups'), {
    method: 'POST',
    body: { code },
    signal,
  })
  return { access: 'PUBLIC', booking }
}

export function changeBookingStatus(
  code: string,
  status: CustomerDecision,
): Promise<CustomerBooking> {
  return apiRequest<CustomerBooking>(bookingPath(code), { method: 'PATCH', body: { status } })
}

/** One photo per request, multipart field "photo". */
export function uploadParcelPhoto(code: string, photo: File): Promise<unknown> {
  const form = new FormData()
  form.append('photo', photo, photo.name)
  return apiRequest<unknown>(publicPath(`/parcels/${encodeURIComponent(code)}/photos`), {
    method: 'POST',
    body: form,
  })
}

/** A code to open the booking on another device. */
export function createAccessCode(code: string): Promise<AccessCode> {
  return apiRequest<AccessCode>(bookingPath(code, '/access-codes'), { method: 'POST' })
}

/** Uses an access code: from now on this browser may manage the booking. */
export function redeemAccessCode(code: string, accessCode: string): Promise<void> {
  return apiRequest<void>(bookingPath(code, '/accesses'), {
    method: 'POST',
    body: { accessCode },
  })
}

/** This browser gives up its access to the booking, and only to that one. */
export function forgetBooking(code: string): Promise<void> {
  return apiRequest<void>(bookingPath(code, '/accesses/current'), { method: 'DELETE' })
}
