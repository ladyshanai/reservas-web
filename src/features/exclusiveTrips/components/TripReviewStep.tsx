import type { UseFormReturn } from 'react-hook-form'
import type { PaymentMethod } from '../../../shared/booking/paymentMethods'
import type { ContactChannel } from '../../../shared/booking/types'
import { ContactReview } from '../../../shared/forms/ContactReview'
import { formatDayTitle } from '../../../shared/format/dates'
import { ReviewSection } from '../../../shared/ui'
import type { OfferingRate } from '../../catalog'
import { CancellationTerms } from '../../company'
import { PaymentReview } from '../../payments'
import type { ExclusiveTripFormValues } from '../schemas'
import type { TripRoute } from '../types'

export interface TripReviewStepProps {
  readonly form: UseFormReturn<ExclusiveTripFormValues>
  readonly register: UseFormReturn<ExclusiveTripFormValues>['register']
  readonly date: string
  readonly route: TripRoute | undefined
  readonly rate: OfferingRate
  readonly methods: readonly PaymentMethod[]
  readonly channels: readonly ContactChannel[]
  readonly onEditDay: () => void
  readonly onEditTrip: () => void
  readonly onEditContact: () => void
}

/** Last step: the whole trip, its price and how it is paid. */
export function TripReviewStep({
  form,
  register,
  date,
  route,
  rate,
  methods,
  channels,
  onEditDay,
  onEditTrip,
  onEditContact,
}: TripReviewStepProps) {
  const values = form.getValues()
  return (
    <>
      <ReviewSection
        title="Fecha y horario"
        onEdit={onEditDay}
        items={[
          { label: 'Fecha', value: `${formatDayTitle(date)}, ${values.requestedTime} h` },
          route && { label: 'Recorrido', value: route.name },
        ]}
      />
      <ReviewSection
        title="Origen, destino y pasajeros"
        onEdit={onEditTrip}
        items={[
          { label: 'Origen', value: values.originAddress },
          { label: 'Destino', value: values.destinationAddress },
          { label: 'Pasajeros', value: values.passengers },
          values.flightCode !== '' && { label: 'Vuelo', value: values.flightCode },
        ]}
      />
      <ContactReview customer={values.customer} channels={channels} onEdit={onEditContact} />
      <PaymentReview
        methods={methods}
        field={{
          ...register('paymentMethod'),
          error: form.formState.errors.paymentMethod?.message,
        }}
        amount={rate.amount}
        currency={rate.currency}
        held="el día"
      >
        <CancellationTerms date={date} time={values.requestedTime} />
      </PaymentReview>
    </>
  )
}
