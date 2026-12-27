import { useNavigate } from 'react-router'
import { confirmationState } from '../../../shared/booking/confirmation'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { Alert, Spinner } from '../../../shared/ui'
import { OFFERING_CODES, useOfferingRates, useOfferingsWithCode } from '../../catalog'
import { usePublicOffering } from '../../company'
import { ExclusiveTripWizard } from '../components/ExclusiveTripWizard'
import { useTripRoutes } from '../hooks/useExclusiveTrips'

export function NewExclusiveTripPage() {
  const navigate = useNavigate()
  const service = usePublicOffering(OFFERING_CODES.EXCLUSIVE)
  const offerings = useOfferingsWithCode(OFFERING_CODES.EXCLUSIVE)
  const rates = useOfferingRates(offerings.data?.[0]?.id ?? null)
  const routes = useTripRoutes()
  const error = offerings.error ?? rates.error ?? routes.error

  if (error) return <Alert tone="error">{error.message}</Alert>
  if (offerings.data?.length === 0) {
    return <Alert tone="info">No hay servicios disponibles para reservar.</Alert>
  }
  if (!rates.data || !routes.data) return <Spinner label="Cargando el servicio…" />

  return (
    <ExclusiveTripWizard
      routes={routes.data}
      rates={rates.data}
      daysAhead={service?.windowDays}
      onBooked={(created, codeSentBy) =>
        navigate(BOOKING_CONFIRMED_PATH, {
          state: confirmationState(created, codeSentBy),
        })
      }
    />
  )
}
