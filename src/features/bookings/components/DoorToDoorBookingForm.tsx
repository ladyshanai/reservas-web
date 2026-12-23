import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { ContactChannel, CreatedBooking } from '../../../shared/booking/types'
import type { SendBooking } from '../../../shared/booking/useBookingRequest'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import {
  CUSTOMER_SERVER_FIELDS,
  EMPTY_CUSTOMER,
  toNewCustomer,
  type BookedBy,
} from '../../../shared/forms/customer'
import { CustomerFields } from '../../../shared/forms/CustomerFields'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button, FormSection, TextField } from '../../../shared/ui'
import { useCreateDoorToDoorBooking } from '../hooks/useBookingMutations'
import type { NewDoorToDoorBooking } from '../types'
import {
  doorToDoorBookingSchema,
  MAX_SEATS_PER_BOOKING,
  type DoorToDoorBookingFormValues,
} from '../schemas'
import type { OfferingRate, Slot } from '../../catalog'

export interface DoorToDoorBookingFormProps {
  readonly slot: Slot
  /** Rate in force on the slot date; without it the backend rejects the booking. */
  readonly rate: OfferingRate | null
  readonly bookedBy: BookedBy
  /** Sends the booking: the web and the panel use different endpoints. */
  readonly createBooking: SendBooking<NewDoorToDoorBooking, CreatedBooking>
  /** Gets the new booking and where its code was sent. */
  readonly onBooked: (created: CreatedBooking, codeSentBy: ContactChannel) => void
}

const SERVER_FIELDS = [
  'seats',
  'originAddress',
  'destinationAddress',
  'flightCode',
  ...CUSTOMER_SERVER_FIELDS,
] as const

const TEXTS: Record<BookedBy, { trip: string; flight: string; submit: string; noPrice: string }> = {
  CUSTOMER: {
    trip: 'Tu viaje',
    flight: 'Solo si vas o venís del aeropuerto, por ejemplo AR1234.',
    submit: 'Reservar y pagar',
    noPrice:
      'Todavía no hay precio cargado para esta fecha. Probá con otra salida o consultá a la empresa.',
  },
  COMPANY: {
    trip: 'Viaje',
    flight: 'Solo si va o viene del aeropuerto, por ejemplo AR1234.',
    submit: 'Crear reserva',
    noPrice: 'No hay precio cargado para esta fecha. Cargalo en Configuración, Tarifas.',
  },
}

export function DoorToDoorBookingForm({
  slot,
  rate,
  bookedBy,
  createBooking,
  onBooked,
}: DoorToDoorBookingFormProps) {
  const creation = useCreateDoorToDoorBooking(createBooking)
  const texts = TEXTS[bookedBy]
  const schema = useMemo(() => doorToDoorBookingSchema(slot.freeSeats), [slot.freeSeats])
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<DoorToDoorBookingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      seats: 1,
      originAddress: '',
      destinationAddress: '',
      flightCode: '',
      customer: EMPTY_CUSTOMER,
    },
  })

  const seats = useWatch({ control, name: 'seats' })
  const maxSeats = Math.min(slot.freeSeats, MAX_SEATS_PER_BOOKING)
  const total = rate && Number.isInteger(seats) && seats > 0 ? rate.amount * seats : null

  const onSubmit = handleSubmit(({ flightCode, customer, ...values }) => {
    creation.mutate(
      {
        slotId: slot.id,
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

  if (!rate) {
    return <Alert tone="info">{texts.noPrice}</Alert>
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
      {creation.isError && <Alert tone="error">{creation.error.message}</Alert>}
      <FormSection title={texts.trip}>
        <TextField
          label="Lugares"
          type="number"
          inputMode="numeric"
          min={1}
          max={maxSeats}
          hint={`Hasta ${maxSeats}.`}
          error={errors.seats?.message}
          {...register('seats', { valueAsNumber: true })}
        />
      </FormSection>
      <FormSection columns={2}>
        <TextField
          label="Dirección de origen"
          autoComplete={bookedBy === 'CUSTOMER' ? 'street-address' : 'off'}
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
        hint={texts.flight}
        autoCapitalize="characters"
        error={errors.flightCode?.message}
        {...register('flightCode')}
      />
      <CustomerFields register={register} errors={errors} bookedBy={bookedBy} />
      <p
        className="rounded-lg border border-line bg-canvas px-4 py-3 text-lg font-semibold text-ink"
        aria-live="polite"
      >
        Total: {total === null ? '—' : formatMoney(total, rate.currency)}
      </p>
      <Button type="submit" size="lg" fullWidth isLoading={creation.isPending}>
        {texts.submit}
      </Button>
    </form>
  )
}
