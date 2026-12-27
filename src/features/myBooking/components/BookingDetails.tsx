import type { CustomerBooking } from '../types'
import { DoorToDoorDetails } from './DoorToDoorDetails'
import { ExclusiveTripDetails } from './ExclusiveTripDetails'
import { ParcelDetails } from './ParcelDetails'

export interface BookingDetailsProps {
  readonly found: CustomerBooking
}

/** Each kind of booking has its own details and actions. */
export function BookingDetails({ found }: BookingDetailsProps) {
  if (found.parcel) {
    return <ParcelDetails found={found} parcel={found.parcel} />
  }
  if (found.exclusiveTrip) {
    return <ExclusiveTripDetails found={found} trip={found.exclusiveTrip} />
  }
  return <DoorToDoorDetails found={found} />
}
