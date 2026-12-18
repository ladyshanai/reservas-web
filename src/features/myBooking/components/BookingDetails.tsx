import type { BookingAccess } from '../../../shared/booking/types'
import type { CustomerBooking } from '../types'
import { DoorToDoorDetails } from './DoorToDoorDetails'
import { ExclusiveTripDetails } from './ExclusiveTripDetails'
import { ParcelDetails } from './ParcelDetails'

export interface BookingDetailsProps {
  readonly found: CustomerBooking
  readonly access: BookingAccess
}

/** Each kind of booking has its own details and actions. */
export function BookingDetails({ found, access }: BookingDetailsProps) {
  if (found.parcel) {
    return <ParcelDetails booking={found.booking} parcel={found.parcel} access={access} />
  }
  if (found.exclusiveTrip) {
    return (
      <ExclusiveTripDetails booking={found.booking} trip={found.exclusiveTrip} access={access} />
    )
  }
  return <DoorToDoorDetails found={found} access={access} />
}
