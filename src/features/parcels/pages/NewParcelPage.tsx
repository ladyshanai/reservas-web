import { useNavigate } from 'react-router'
import { confirmationState } from '../../../shared/booking/confirmation'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { OFFERING_CODES } from '../../catalog'
import { usePublicOffering } from '../../company'
import { ParcelWizard } from '../components/ParcelWizard'

export function NewParcelPage() {
  const navigate = useNavigate()
  const service = usePublicOffering(OFFERING_CODES.PARCEL)
  return (
    <ParcelWizard
      daysAhead={service?.windowDays}
      onRequested={(created, codeSentBy) =>
        navigate(BOOKING_CONFIRMED_PATH, {
          state: confirmationState(created, codeSentBy),
        })
      }
    />
  )
}
