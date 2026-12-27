import { Navigate, useLocation } from 'react-router'
import { readConfirmation, type ConfirmationState } from '../../../shared/booking/confirmation'
import { MY_BOOKING_PATH } from '../../../shared/routing/paths'
import { ParcelPhotoUploads } from '../../parcels'
import { BookingOutcome } from '../components/BookingOutcome'
import { useFreshBooking } from '../hooks/useMyBooking'

/** Shown after booking: the code is what the customer needs to come back. */
export function BookingConfirmationPage() {
  const { state } = useLocation()
  const confirmation = readConfirmation(state)
  if (!confirmation) {
    // Opened directly (no booking just made): the lookup page is the useful place.
    return <Navigate to={MY_BOOKING_PATH} replace />
  }
  return <JustBooked confirmation={confirmation} />
}

/** What the browser remembers is only for the first moment: it may be paid, or out of time, when the page is seen again. */
function JustBooked({ confirmation }: { readonly confirmation: ConfirmationState }) {
  const { booking, kind, paymentOptions, codeSentBy } = confirmation
  const { data } = useFreshBooking(booking.code)
  const found =
    data?.access === 'FULL'
      ? data.booking
      : {
          booking,
          kind,
          paymentOptions,
          transfer: null,
          parcel: null,
          exclusiveTrip: null,
          paymentStatus: null,
          cancellation: null,
        }
  return (
    <BookingOutcome found={found} codeSentBy={codeSentBy}>
      {kind === 'PARCEL' && <ParcelPhotoUploads code={booking.code} />}
    </BookingOutcome>
  )
}
