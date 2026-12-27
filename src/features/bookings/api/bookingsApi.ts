import { apiRequest, publicPath } from '../../../shared/api'
import type { CreatedBooking } from '../../../shared/booking/types'
import type { RequestIdentity } from '../../../shared/booking/useBookingRequest'
import type { NewDoorToDoorBooking } from '../types'

export function createDoorToDoorBooking(
  booking: NewDoorToDoorBooking,
  identity?: RequestIdentity,
): Promise<CreatedBooking> {
  return apiRequest<CreatedBooking>(publicPath('/bookings'), {
    method: 'POST',
    body: booking,
    ...identity,
  })
}
