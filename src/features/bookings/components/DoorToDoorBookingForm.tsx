import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { PaymentMethod } from '../../../shared/booking/paymentMethods'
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
import { doorToDoorBookingSchema, type DoorToDoorBookingFormValues } from '../schemas'
import type { OfferingRate, Slot } from '../../catalog'
import { CancellationTerms, useMessageChannels } from '../../company'
import {
  bookLabel,
  methodToUse,
  PaymentMethodField,
  usePaymentMethods,
  useRefreshPaymentMethods,
} from '../../payments'

/** T: what the backend answers; the panel gets more than a customer. */
export interface DoorToDoorBookingFormProps<T extends CreatedBooking> {
  readonly slot: Slot
  /** Rate in force on the slot date; without it the backend rejects the booking. */
  readonly rate: OfferingRate | null
  /** Most seats the company takes in one booking; undefined if it is not known (the API decides). */
  readonly seatsPerBooking: number | undefined
  readonly bookedBy: BookedBy
  /** Sends the booking: the web and the panel use different endpoints. */
  readonly createBooking: SendBooking<NewDoorToDoorBooking, T>
  /** Gets the new booking and where its code was sent. */
  readonly onBooked: (created: T, codeSentBy: ContactChannel | null) => void
}

/** The company chooses nothing: it collects the bookings it makes as it can. */
const NO_METHODS: readonly PaymentMethod[] = []

const SERVER_FIELDS = [
  'seats',
  'originAddress',
  'destinationAddress',
  'flightCode',
  'paymentMethod',
  ...CUSTOMER_SERVER_FIELDS,
] as const

const TEXTS: Record<BookedBy, { trip: string; flight: string; noPrice: string }> = {
  CUSTOMER: {
    trip: 'Tu viaje',
    flight: 'Solo si vas o venís del aeropuerto, por ejemplo AR1234.',
    noPrice:
      'Todavía no hay precio cargado para esta fecha. Probá con otra salida o consultá a la empresa.',
  },
  COMPANY: {
    trip: 'Viaje',
    flight: 'Solo si va o viene del aeropuerto, por ejemplo AR1234.',
    noPrice: 'No hay precio cargado para esta fecha. Cargalo en Configuración, Tarifas.',
  },
}

export function DoorToDoorBookingForm<T extends CreatedBooking>({
  slot,
  rate,
  seatsPerBooking,
  bookedBy,
  createBooking,
  onBooked,
}: DoorToDoorBookingFormProps<T>) {
  const channels = useMessageChannels()
  const creation = useCreateDoorToDoorBooking(createBooking)
  const offered = usePaymentMethods()
  const refreshMethods = useRefreshPaymentMethods()
  const methods = bookedBy === 'CUSTOMER' ? offered : NO_METHODS
  const texts = TEXTS[bookedBy]
  const maxSeats = Math.min(slot.freeSeats, seatsPerBooking ?? slot.freeSeats)
  const schema = useMemo(() => doorToDoorBookingSchema(maxSeats, methods), [maxSeats, methods])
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
  const chosen = useWatch({ control, name: 'paymentMethod' })
  const total = rate && Number.isInteger(seats) && seats > 0 ? rate.amount * seats : null

  const onSubmit = handleSubmit(({ flightCode, customer, paymentMethod, ...values }) => {
    creation.mutate(
      {
        slotId: slot.id,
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
      <CustomerFields register={register} errors={errors} bookedBy={bookedBy} channels={channels} />
      <PaymentMethodField
        methods={methods}
        error={errors.paymentMethod?.message}
        {...register('paymentMethod')}
      />
      <p
        className="rounded-lg border border-line bg-canvas px-4 py-3 text-lg font-semibold text-ink"
        aria-live="polite"
      >
        Total: {total === null ? '—' : formatMoney(total, rate.currency)}
      </p>
      {bookedBy === 'CUSTOMER' && <CancellationTerms date={slot.date} time={slot.departureTime} />}
      <Button type="submit" size="lg" fullWidth isLoading={creation.isPending}>
        {bookedBy === 'CUSTOMER' ? bookLabel(methods, chosen) : 'Crear reserva'}
      </Button>
    </form>
  )
}
