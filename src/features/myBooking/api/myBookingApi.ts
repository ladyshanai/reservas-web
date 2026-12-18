import { apiRequest, publicPath } from '../../../shared/api'
import type { CustomerDecision } from '../../../shared/booking/bookingStatus'
import type { BookingAccess } from '../../../shared/booking/types'
import type { CustomerBooking } from '../types'

/** POST on purpose: the phone travels in the body, never in the URL (logs, history). */
export function lookUpBooking(access: BookingAccess): Promise<CustomerBooking> {
  return apiRequest<CustomerBooking>(publicPath('/booking-lookups'), {
    method: 'POST',
    body: access,
  })
}

export function changeBookingStatus(
  { code, phone }: BookingAccess,
  status: CustomerDecision,
): Promise<CustomerBooking> {
  return apiRequest<CustomerBooking>(publicPath(`/bookings/${encodeURIComponent(code)}`), {
    method: 'PATCH',
    body: { phone, status },
  })
}

/** One photo per request, multipart field "photo"; the phone proves the booking is the customer's. */
export function uploadParcelPhoto({ code, phone }: BookingAccess, photo: File): Promise<unknown> {
  const form = new FormData()
  form.append('photo', photo, photo.name)
  form.append('phone', phone)
  return apiRequest<unknown>(publicPath(`/parcels/${encodeURIComponent(code)}/photos`), {
    method: 'POST',
    body: form,
  })
}
