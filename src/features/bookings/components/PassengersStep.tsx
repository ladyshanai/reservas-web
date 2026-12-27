import { useController, type UseFormReturn } from 'react-hook-form'
import { AddressFields, OptionalFlightField } from '../../../shared/forms/TripFields'
import { formatMoney } from '../../../shared/format/money'
import { Card, CardHeader, QuantityField } from '../../../shared/ui'
import type { OfferingRate, Slot } from '../../catalog'
import type { DoorToDoorBookingFormValues } from '../schemas'

export interface PassengersStepProps {
  readonly form: UseFormReturn<DoorToDoorBookingFormValues>
  readonly register: UseFormReturn<DoorToDoorBookingFormValues>['register']
  readonly slot: Slot
  readonly rate: OfferingRate
  readonly maxSeats: number
}

/** Second step: how many travel, what it costs, and from where to where. */
export function PassengersStep({ form, register, slot, rate, maxSeats }: PassengersStepProps) {
  const { errors } = form.formState
  const seats = useController({ control: form.control, name: 'seats' })
  const count = seats.field.value
  const free = slot.freeSeats === 1 ? 'Queda 1 lugar.' : `Quedan ${slot.freeSeats} lugares.`
  const limit = maxSeats < slot.freeSeats ? ` Hasta ${maxSeats} por reserva.` : ''

  return (
    <>
      <Card className="flex flex-col gap-4">
        <QuantityField
          ref={seats.field.ref}
          label="Pasajeros"
          value={count}
          max={maxSeats}
          hint={free + limit}
          error={errors.seats?.message}
          onChange={(value) => {
            seats.field.onChange(value)
            form.clearErrors('seats')
          }}
        />
        <p
          aria-live="polite"
          className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line pt-4 text-ink-muted"
        >
          <span>
            {count === 1 ? '1 lugar' : `${count} lugares`} de{' '}
            {formatMoney(rate.amount, rate.currency)}
          </span>
          <strong className="text-xl font-semibold text-ink">
            <span className="sr-only">Total: </span>
            {formatMoney(rate.amount * count, rate.currency)}
          </strong>
        </p>
      </Card>
      <Card className="flex flex-col gap-4">
        <CardHeader title="¿Dónde te buscamos y te dejamos?" />
        <AddressFields register={register} errors={errors} bookedBy="CUSTOMER" />
        <OptionalFlightField
          register={register}
          errors={errors}
          initiallyShown={form.getValues('flightCode') !== ''}
          onHide={() => {
            form.setValue('flightCode', '')
            form.clearErrors('flightCode')
          }}
        />
      </Card>
    </>
  )
}
