import { useState } from 'react'
import { useNavigate } from 'react-router'
import { confirmationState } from '../../../shared/booking/confirmation'
import { BOOKING_CONFIRMED_PATH } from '../../../shared/routing/paths'
import { Alert, Card, CardHeader, PageContainer, Spinner } from '../../../shared/ui'
import { OfferingPicker, OFFERING_CODES, useOfferingsWithCode } from '../../catalog'
import { usePublicOffering } from '../../company'
import { DoorToDoorWizard } from '../components/DoorToDoorWizard'

export function NewBookingPage() {
  const navigate = useNavigate()
  const offerings = useOfferingsWithCode(OFFERING_CODES.DOOR_TO_DOOR)
  const service = usePublicOffering(OFFERING_CODES.DOOR_TO_DOOR)
  const [chosenOfferingId, setChosenOfferingId] = useState<number | null>(null)

  if (offerings.isPending) return <Spinner label="Cargando servicios…" />
  if (offerings.isError) return <Alert tone="error">{offerings.error.message}</Alert>
  if (offerings.data.length === 0) {
    return <Alert tone="info">No hay servicios disponibles para reservar.</Alert>
  }

  // With a single offering there is nothing to choose.
  const offeringId = chosenOfferingId ?? (offerings.data.length === 1 ? offerings.data[0].id : null)

  return (
    <div className="flex flex-col gap-6">
      {offerings.data.length > 1 && (
        <PageContainer>
          <Card>
            <CardHeader title="Servicio" />
            <OfferingPicker
              offerings={offerings.data}
              selectedId={offeringId}
              onSelect={setChosenOfferingId}
            />
          </Card>
        </PageContainer>
      )}
      {offeringId !== null && (
        <DoorToDoorWizard
          key={offeringId}
          offeringId={offeringId}
          daysAhead={service?.windowDays}
          seatsPerBooking={service?.maxSeats}
          onBooked={(created, codeSentBy) =>
            navigate(BOOKING_CONFIRMED_PATH, {
              state: confirmationState(created, codeSentBy),
            })
          }
        />
      )}
    </div>
  )
}
