import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { PaymentMethod } from '../../../shared/booking/paymentMethods'
import type { CreatedBooking } from '../../../shared/booking/types'
import type { SendBooking } from '../../../shared/booking/useBookingRequest'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { CUSTOMER_SERVER_FIELDS, toNewCustomer } from '../../../shared/forms/customer'
import { CustomerFields } from '../../../shared/forms/CustomerFields'
import { AddressFields, FlightField } from '../../../shared/forms/TripFields'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button, FormSection, TextField } from '../../../shared/ui'
import type { OfferingRate, Slot } from '../../catalog'
import { useMessageChannels } from '../../company'
import { useCreateDoorToDoorBooking } from '../hooks/useBookingMutations'
import {
  doorToDoorBookingSchema,
  EMPTY_BOOKING,
  type DoorToDoorBookingFormValues,
} from '../schemas'
import type { NewDoorToDoorBooking } from '../types'

/** T: what the panel gets back, more than a customer. */
export interface DoorToDoorBookingFormProps<T extends CreatedBooking> {
  readonly slot: Slot
  /** Rate in force on the slot date; without it the backend rejects the booking. */
  readonly rate: OfferingRate | null
  /** Most seats the company takes in one booking; undefined if it is not known (the API decides). */
  readonly seatsPerBooking: number | undefined
  readonly createBooking: SendBooking<NewDoorToDoorBooking, T>
  readonly onBooked: (created: T) => void
}

/** The company chooses nothing: it collects the bookings it makes as it can. */
const NO_METHODS: readonly PaymentMethod[] = []

const SERVER_FIELDS = [
  'seats',
  'originAddress',
  'destinationAddress',
  'flightCode',
  ...CUSTOMER_SERVER_FIELDS,
] as const

/** The company books for a customer: everything on one screen. Customers have DoorToDoorWizard. */
export function DoorToDoorBookingForm<T extends CreatedBooking>({
  slot,
  rate,
  seatsPerBooking,
  createBooking,
  onBooked,
}: DoorToDoorBookingFormProps<T>) {
  const channels = useMessageChannels()
  const creation = useCreateDoorToDoorBooking(createBooking)
  const maxSeats = Math.min(slot.freeSeats, seatsPerBooking ?? slot.freeSeats)
  const schema = useMemo(() => doorToDoorBookingSchema(maxSeats, NO_METHODS), [maxSeats])
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<DoorToDoorBookingFormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_BOOKING,
  })

  const seats = useWatch({ control, name: 'seats' })
  const total = rate && Number.isInteger(seats) && seats > 0 ? rate.amount * seats : null

  const onSubmit = handleSubmit(
    ({ flightCode, customer, seats: chosenSeats, originAddress, destinationAddress }) => {
      creation.mutate(
        {
          slotId: slot.id,
          seats: chosenSeats,
          originAddress,
          destinationAddress,
          flightCode: flightCode || undefined,
          customer: toNewCustomer(customer, channels),
        },
        {
          onSuccess: onBooked,
          onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
        },
      )
    },
  )

  if (!rate) {
    return (
      <Alert tone="info">
        No hay precio cargado para esta fecha. Cargalo en Configuración, Tarifas.
      </Alert>
    )
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
      {creation.isError && <Alert tone="error">{creation.error.message}</Alert>}
      <FormSection title="Viaje">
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
      <AddressFields register={register} errors={errors} bookedBy="COMPANY" />
      <FlightField register={register} errors={errors} />
      <CustomerFields register={register} errors={errors} bookedBy="COMPANY" channels={channels} />
      <p
        className="rounded-lg border border-line bg-canvas px-4 py-3 text-lg font-semibold text-ink"
        aria-live="polite"
      >
        Total: {total === null ? '—' : formatMoney(total, rate.currency)}
      </p>
      <Button type="submit" size="lg" fullWidth isLoading={creation.isPending}>
        Crear reserva
      </Button>
    </form>
  )
}
