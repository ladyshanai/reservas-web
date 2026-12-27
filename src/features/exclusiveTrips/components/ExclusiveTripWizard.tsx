import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { BookingWizard } from '../../../shared/booking/BookingWizard'
import { formSteps, type FormStep } from '../../../shared/booking/formSteps'
import { TripSummary } from '../../../shared/booking/TripSummary'
import type { ContactChannel, CreatedBooking } from '../../../shared/booking/types'
import { useWizardSteps } from '../../../shared/booking/useWizardSteps'
import { CUSTOMER_SERVER_FIELDS, toNewCustomer } from '../../../shared/forms/customer'
import { CustomerFields } from '../../../shared/forms/CustomerFields'
import { Card } from '../../../shared/ui'
import { rateOn, type OfferingRate } from '../../catalog'
import { useMessageChannels } from '../../company'
import { bookLabel, methodToUse, usePaymentMethods, useRefreshPaymentMethods } from '../../payments'
import { getExclusiveTripCalendar } from '../api/exclusiveTripsApi'
import {
  exclusiveTripKeys,
  useAvailableDays,
  useCreateExclusiveTrip,
} from '../hooks/useExclusiveTrips'
import { emptyTrip, exclusiveTripSchema, type ExclusiveTripFormValues } from '../schemas'
import type { TripRoute } from '../types'
import { TripDayStep } from './TripDayStep'
import { TripPassengersStep } from './TripPassengersStep'
import { TripReviewStep } from './TripReviewStep'

const STEPS: readonly FormStep<ExclusiveTripFormValues>[] = [
  {
    name: 'Fecha y horario',
    title: '¿Cuándo viajás?',
    description: 'El vehículo es solo para vos y tu grupo, en el horario que elijas.',
    fields: ['routeId', 'requestedTime'],
  },
  {
    name: 'Origen, destino y pasajeros',
    title: 'Origen, destino y pasajeros',
    fields: ['originAddress', 'destinationAddress', 'flightCode', 'passengers'],
  },
  {
    name: 'Datos de contacto',
    title: 'Tus datos',
    description: 'La empresa los usa para coordinar el viaje con vos.',
    fields: CUSTOMER_SERVER_FIELDS,
  },
  { name: 'Revisión y confirmación', title: 'Revisá tu viaje', fields: ['paymentMethod'] },
]
const LAST_STEP = STEPS.length - 1

export interface ExclusiveTripWizardProps {
  /** The ones to choose from; empty when the company has none. */
  readonly routes: readonly TripRoute[]
  readonly rates: readonly OfferingRate[]
  /** Last bookable day, counted from today; undefined if it is not known. */
  readonly daysAhead: number | undefined
  /** Gets the new booking and where its code was sent. */
  readonly onBooked: (created: CreatedBooking, codeSentBy: ContactChannel | null) => void
}

/** Booking of a whole vehicle for a day, in four steps. What the customer writes stays in memory. */
export function ExclusiveTripWizard({
  routes,
  rates,
  daysAhead,
  onBooked,
}: ExclusiveTripWizardProps) {
  const channels = useMessageChannels()
  const methods = usePaymentMethods()
  const refreshMethods = useRefreshPaymentMethods()
  const creation = useCreateExclusiveTrip()
  const days = useAvailableDays()

  const [date, setDate] = useState<string | null>(null)
  const [isDayMissing, setIsDayMissing] = useState(false)
  // Taken from the fresh list: a day someone else took meanwhile stops being chosen.
  const day = days.data?.find((available) => available.date === date) ?? null
  // The limit only counts with a day; without one there is no way past the first step.
  const maxPassengers = day?.maxPassengers ?? 1
  const form = useForm<ExclusiveTripFormValues>({
    resolver: zodResolver(exclusiveTripSchema(maxPassengers, routes.length > 0, methods)),
    defaultValues: emptyTrip(routes),
  })
  const [chosenRouteId, chosenMethod, requestedTime] = useWatch({
    control: form.control,
    name: ['routeId', 'paymentMethod', 'requestedTime'],
  })
  const route = routes.find(({ id }) => String(id) === chosenRouteId)
  const rate = day && rateOn(rates, day.date, { routeId: route?.id ?? null })
  // Once booked the day is taken, and the next page is already on its way.
  const { current, goNext, goBackTo } = useWizardSteps(rate !== null || creation.isSuccess)
  const { register, isValid, showInvalid, showServerErrors } = formSteps(form, STEPS, goBackTo)

  const book = form.handleSubmit(({ routeId, flightCode, customer, paymentMethod, ...values }) => {
    if (!day) return
    creation.mutate(
      {
        date: day.date,
        routeId: routeId ? Number(routeId) : undefined,
        ...values,
        flightCode: flightCode || undefined,
        paymentMethod: methodToUse(methods, paymentMethod),
        customer: toNewCustomer(customer, channels),
      },
      {
        onSuccess: (created, request) => onBooked(created, request.customer.notifyBy ?? null),
        onError: (error) => {
          showServerErrors(error)
          refreshMethods(error)
        },
      },
    )
  }, showInvalid)

  const next = async () => {
    if (current === LAST_STEP) return book()
    if (!day) return setIsDayMissing(true)
    // Without a price the step already says so.
    if ((await isValid(current)) && rate) {
      creation.reset()
      goNext()
    }
  }

  return (
    <BookingWizard
      steps={STEPS}
      current={current}
      isWide={current === 0}
      onBack={() => goBackTo(current - 1)}
      onNext={() => void next()}
      nextLabel={current === LAST_STEP ? bookLabel(methods, chosenMethod) : undefined}
      isSending={creation.isPending}
      error={creation.error?.message}
    >
      {(current === 1 || current === 2) && day && (
        <TripSummary
          date={day.date}
          time={requestedTime}
          route={route?.name}
          changeLabel="Cambiar la fecha y el horario"
          onChange={() => goBackTo(0)}
        />
      )}
      {current === 0 && (
        <TripDayStep
          source={{
            queryKey: exclusiveTripKeys.calendar,
            fetchDays: getExclusiveTripCalendar,
            daysAhead,
          }}
          date={date}
          onDateChange={(isoDate) => {
            setDate(isoDate)
            setIsDayMissing(false)
          }}
          isLoading={days.isPending}
          loadError={days.error?.message}
          error={isDayMissing ? 'Elegí un día para continuar.' : undefined}
          form={form}
          register={register}
          day={day}
          routes={routes}
          rates={rates}
        />
      )}
      {current === 1 && (
        <TripPassengersStep form={form} register={register} maxPassengers={maxPassengers} />
      )}
      {current === 2 && (
        <Card>
          <CustomerFields
            register={register}
            errors={form.formState.errors}
            channels={channels}
            isTitleHidden
          />
        </Card>
      )}
      {current === LAST_STEP && day && rate && (
        <TripReviewStep
          form={form}
          register={register}
          date={day.date}
          route={route}
          rate={rate}
          methods={methods}
          channels={channels}
          onEditDay={() => goBackTo(0)}
          onEditTrip={() => goBackTo(1)}
          onEditContact={() => goBackTo(2)}
        />
      )}
    </BookingWizard>
  )
}
