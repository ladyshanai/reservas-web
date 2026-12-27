import type { UseFormReturn } from 'react-hook-form'
import type { PaymentMethod } from '../../../shared/booking/paymentMethods'
import type { ContactChannel } from '../../../shared/booking/types'
import { ContactReview } from '../../../shared/forms/ContactReview'
import { formatDayTitle, formatTime } from '../../../shared/format/dates'
import { ReviewSection } from '../../../shared/ui'
import type { OfferingRate, Slot } from '../../catalog'
import { CancellationTerms } from '../../company'
import { PaymentReview } from '../../payments'
import type { DoorToDoorBookingFormValues } from '../schemas'

export interface ReviewStepProps {
  readonly form: UseFormReturn<DoorToDoorBookingFormValues>
  readonly register: UseFormReturn<DoorToDoorBookingFormValues>['register']
  readonly slot: Slot
  readonly rate: OfferingRate
  readonly methods: readonly PaymentMethod[]
  readonly channels: readonly ContactChannel[]
  readonly onEditDeparture: () => void
  readonly onEditTrip: () => void
  readonly onEditContact: () => void
}

/** Last step: everything the customer is about to book, and how they will pay. */
export function ReviewStep({
  form,
  register,
  slot,
  rate,
  methods,
  channels,
  onEditDeparture,
  onEditTrip,
  onEditContact,
}: ReviewStepProps) {
  const { seats, originAddress, destinationAddress, flightCode, customer } = form.getValues()
  return (
    <>
      <ReviewSection
        title="Salida"
        onEdit={onEditDeparture}
        items={[
          {
            label: 'Fecha',
            value: `${formatDayTitle(slot.date)}, ${formatTime(slot.departureTime)} h`,
          },
          slot.route !== null && { label: 'Recorrido', value: slot.route },
        ]}
      />
      <ReviewSection
        title="Pasajeros y direcciones"
        onEdit={onEditTrip}
        items={[
          { label: 'Pasajeros', value: seats },
          { label: 'Origen', value: originAddress },
          { label: 'Destino', value: destinationAddress },
          flightCode !== '' && { label: 'Vuelo', value: flightCode },
        ]}
      />
      <ContactReview customer={customer} channels={channels} onEdit={onEditContact} />
      <PaymentReview
        methods={methods}
        field={{
          ...register('paymentMethod'),
          error: form.formState.errors.paymentMethod?.message,
        }}
        amount={rate.amount * seats}
        currency={rate.currency}
        held="los lugares"
      >
        <CancellationTerms date={slot.date} time={slot.departureTime} />
      </PaymentReview>
    </>
  )
}
