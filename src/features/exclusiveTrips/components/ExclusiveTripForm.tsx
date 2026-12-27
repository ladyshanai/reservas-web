import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { ContactChannel, CreatedBooking } from '../../../shared/booking/types'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import {
  CUSTOMER_SERVER_FIELDS,
  EMPTY_CUSTOMER,
  toNewCustomer,
} from '../../../shared/forms/customer'
import { CustomerFields } from '../../../shared/forms/CustomerFields'
import { formatMoney } from '../../../shared/format/money'
import {
  Alert,
  Button,
  FormSection,
  RadioGroupField,
  TextField,
  TimeField,
} from '../../../shared/ui'
import type { OfferingRate } from '../../catalog'
import { CancellationTerms, useMessageChannels } from '../../company'
import {
  bookLabel,
  methodToUse,
  PaymentMethodField,
  usePaymentMethods,
  useRefreshPaymentMethods,
} from '../../payments'
import { useCreateExclusiveTrip } from '../hooks/useExclusiveTrips'
import { exclusiveTripSchema, type ExclusiveTripFormValues } from '../schemas'
import { tripPriceOn } from '../tripPrice'
import type { AvailableDay, TripRoute } from '../types'

export interface ExclusiveTripFormProps {
  readonly day: AvailableDay
  /** The ones to choose from; empty when the company has none. */
  readonly routes: readonly TripRoute[]
  readonly rates: readonly OfferingRate[]
  /** Gets the new booking and where its code was sent. */
  readonly onBooked: (created: CreatedBooking, codeSentBy: ContactChannel | null) => void
}

const SERVER_FIELDS = [
  'routeId',
  'requestedTime',
  'passengers',
  'originAddress',
  'destinationAddress',
  'flightCode',
  'paymentMethod',
  ...CUSTOMER_SERVER_FIELDS,
] as const

export function ExclusiveTripForm({ day, routes, rates, onBooked }: ExclusiveTripFormProps) {
  const channels = useMessageChannels()
  const createTrip = useCreateExclusiveTrip()
  const methods = usePaymentMethods()
  const refreshMethods = useRefreshPaymentMethods()
  const schema = useMemo(
    () => exclusiveTripSchema(day.maxPassengers, routes.length > 0, methods),
    [day.maxPassengers, routes.length, methods],
  )
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<ExclusiveTripFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      // With a single route there is nothing to choose.
      routeId: routes.length === 1 ? String(routes[0].id) : '',
      requestedTime: '',
      passengers: 1,
      originAddress: '',
      destinationAddress: '',
      flightCode: '',
      customer: EMPTY_CUSTOMER,
    },
  })

  const requestedTime = useWatch({ control, name: 'requestedTime' })
  const routeId = useWatch({ control, name: 'routeId' })
  const chosen = useWatch({ control, name: 'paymentMethod' })
  const price = tripPriceOn(rates, day.date, routes, routeId ? Number(routeId) : null)

  const onSubmit = handleSubmit(
    ({ routeId: chosenRouteId, flightCode, customer, paymentMethod, ...values }) => {
      createTrip.mutate(
        {
          date: day.date,
          routeId: chosenRouteId ? Number(chosenRouteId) : undefined,
          ...values,
          flightCode: flightCode || undefined,
          paymentMethod: methodToUse(methods, paymentMethod),
          customer: toNewCustomer(customer, channels),
        },
        {
          onSuccess: (created, request) => onBooked(created, request.customer.notifyBy ?? null),
          onError: (error) => {
            applyFieldErrors(error, SERVER_FIELDS, setError)
            refreshMethods(error)
          },
        },
      )
    },
  )

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
      {createTrip.isError && <Alert tone="error">{createTrip.error.message}</Alert>}
      {routes.length > 0 && (
        <FormSection title="Tu viaje">
          <RadioGroupField
            legend="Recorrido"
            options={routes.map(({ id, name }) => ({ value: String(id), label: name }))}
            error={errors.routeId?.message}
            {...register('routeId')}
          />
        </FormSection>
      )}
      <FormSection title={routes.length === 0 ? 'Tu viaje' : undefined} columns={2}>
        <TimeField
          label="Horario deseado"
          hint="El horario en que querés salir."
          error={errors.requestedTime?.message}
          {...register('requestedTime')}
        />
        <TextField
          label="Pasajeros"
          type="number"
          inputMode="numeric"
          min={1}
          max={day.maxPassengers}
          hint={`Hasta ${day.maxPassengers}.`}
          error={errors.passengers?.message}
          {...register('passengers', { valueAsNumber: true })}
        />
      </FormSection>
      <FormSection columns={2}>
        <TextField
          label="Dirección de origen"
          autoComplete="street-address"
          error={errors.originAddress?.message}
          {...register('originAddress')}
        />
        <TextField
          label="Dirección de destino"
          error={errors.destinationAddress?.message}
          {...register('destinationAddress')}
        />
      </FormSection>
      <TextField
        label="Código de vuelo (opcional)"
        hint="Solo si vas o venís del aeropuerto, por ejemplo AR1234."
        autoCapitalize="characters"
        error={errors.flightCode?.message}
        {...register('flightCode')}
      />
      <CustomerFields register={register} errors={errors} channels={channels} />
      <PaymentMethodField
        methods={methods}
        error={errors.paymentMethod?.message}
        {...register('paymentMethod')}
      />
      {price ? (
        <p
          className="rounded-lg border border-line bg-canvas px-4 py-3 text-lg font-semibold text-ink"
          aria-live="polite"
        >
          {price.isFrom ? 'Desde' : 'Total:'} {formatMoney(price.amount, price.currency)} por el
          viaje
          {price.isFrom && (
            <span className="block text-sm font-normal text-ink-muted">
              Elegí el recorrido para ver el precio final.
            </span>
          )}
        </p>
      ) : (
        <Alert tone="error">Ese día todavía no tiene precio. Consultá a la empresa.</Alert>
      )}
      <CancellationTerms date={day.date} time={requestedTime} />
      <Button type="submit" size="lg" fullWidth isLoading={createTrip.isPending} disabled={!price}>
        {bookLabel(methods, chosen)}
      </Button>
    </form>
  )
}
