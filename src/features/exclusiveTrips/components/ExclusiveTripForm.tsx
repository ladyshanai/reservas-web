import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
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
import { useCreateExclusiveTrip } from '../hooks/useExclusiveTrips'
import { TRIP_DIRECTION_LABELS } from '../labels'
import { exclusiveTripSchema, type ExclusiveTripFormValues } from '../schemas'
import type { AvailableDay } from '../types'

export interface ExclusiveTripFormProps {
  readonly day: AvailableDay
  /** Price per trip in force that day; null when the company has not set one. */
  readonly price: OfferingRate | null
  /** Gets the new booking and where its code was sent. */
  readonly onBooked: (created: CreatedBooking, codeSentBy: ContactChannel) => void
}

const DIRECTION_OPTIONS = Object.entries(TRIP_DIRECTION_LABELS).map(([value, label]) => ({
  value,
  label,
}))

const SERVER_FIELDS = [
  'direction',
  'requestedTime',
  'passengers',
  'originAddress',
  'destinationAddress',
  'flightCode',
  ...CUSTOMER_SERVER_FIELDS,
] as const

export function ExclusiveTripForm({ day, price, onBooked }: ExclusiveTripFormProps) {
  const createTrip = useCreateExclusiveTrip()
  const schema = useMemo(() => exclusiveTripSchema(day.maxPassengers), [day.maxPassengers])
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ExclusiveTripFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      direction: 'OUTBOUND',
      requestedTime: '',
      passengers: 1,
      originAddress: '',
      destinationAddress: '',
      flightCode: '',
      customer: EMPTY_CUSTOMER,
    },
  })

  const onSubmit = handleSubmit(({ flightCode, customer, ...values }) => {
    createTrip.mutate(
      {
        date: day.date,
        ...values,
        flightCode: flightCode || undefined,
        customer: toNewCustomer(customer),
      },
      {
        onSuccess: (created, request) => onBooked(created, request.customer.notifyBy),
        onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
      },
    )
  })

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
      {createTrip.isError && <Alert tone="error">{createTrip.error.message}</Alert>}
      <FormSection title="Tu viaje">
        <RadioGroupField
          legend="¿Qué necesitás?"
          options={DIRECTION_OPTIONS}
          error={errors.direction?.message}
          {...register('direction')}
        />
      </FormSection>
      <FormSection columns={2}>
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
      <CustomerFields register={register} errors={errors} />
      {price ? (
        <p className="rounded-lg border border-line bg-canvas px-4 py-3 text-lg font-semibold text-ink">
          Total: {formatMoney(price.amount, price.currency)} por el viaje
        </p>
      ) : (
        <Alert tone="error">Ese día todavía no tiene precio. Consultá a la empresa.</Alert>
      )}
      <Button type="submit" size="lg" fullWidth isLoading={createTrip.isPending} disabled={!price}>
        Reservar y pagar
      </Button>
    </form>
  )
}
