import { useController, type UseFormReturn } from 'react-hook-form'
import { AddressFields, OptionalFlightField } from '../../../shared/forms/TripFields'
import { Card, CardHeader, QuantityField } from '../../../shared/ui'
import type { ExclusiveTripFormValues } from '../schemas'

export interface TripPassengersStepProps {
  readonly form: UseFormReturn<ExclusiveTripFormValues>
  readonly register: UseFormReturn<ExclusiveTripFormValues>['register']
  readonly maxPassengers: number
}

/** Second step: from where to where, and how many travel. */
export function TripPassengersStep({ form, register, maxPassengers }: TripPassengersStepProps) {
  const { errors } = form.formState
  const passengers = useController({ control: form.control, name: 'passengers' })
  return (
    <>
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
      <Card>
        <QuantityField
          ref={passengers.field.ref}
          label="Pasajeros"
          value={passengers.field.value}
          max={maxPassengers}
          hint={`Hasta ${maxPassengers}. El precio es el mismo.`}
          error={errors.passengers?.message}
          onChange={(value) => {
            passengers.field.onChange(value)
            form.clearErrors('passengers')
          }}
        />
      </Card>
    </>
  )
}
