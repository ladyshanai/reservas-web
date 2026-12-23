import { apiRequest, publicPath } from '../../../shared/api'
import type { CreatedBooking } from '../../../shared/booking/types'
import type { NewDoorToDoorBooking } from '../types'

export function createDoorToDoorBooking(
  booking: NewDoorToDoorBooking,
  idempotencyKey?: string,
): Promise<CreatedBooking> {
  return apiRequest<CreatedBooking>(publicPath('/bookings'), {
    method: 'POST',
    body: booking,
    idempotencyKey,
  })
}
