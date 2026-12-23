import type { CreatedBooking } from '../../../shared/booking/types'
import type { SendBooking } from '../../../shared/booking/useBookingRequest'
import { useCreateBooking } from '../../../shared/booking/useCreateBooking'
import { catalogKeys } from '../../catalog'
import type { NewDoorToDoorBooking } from '../types'

/** The web and the panel send it to different endpoints. */
export function useCreateDoorToDoorBooking(
  createBooking: SendBooking<NewDoorToDoorBooking, CreatedBooking>,
) {
  return useCreateBooking(createBooking, catalogKeys.all)
}
