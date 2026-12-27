import { useState } from 'react'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { CheckboxField, FormSection, TextField } from '../ui'
import type { BookedBy } from './customer'

/** Any form of a trip with passengers. */
interface WithTrip {
  originAddress: string
  destinationAddress: string
  flightCode: string
}

interface TripFieldsProps<T extends WithTrip> {
  readonly register: UseFormRegister<T>
  readonly errors: FieldErrors<WithTrip>
}

/** Every form that uses these fields names them the same. */
function forTrip<T extends WithTrip>(register: UseFormRegister<T>) {
  return register as unknown as UseFormRegister<WithTrip>
}

/** Where the trip starts and ends: the same on the web and in the panel. */
export function AddressFields<T extends WithTrip>({
  register,
  errors,
  bookedBy,
}: TripFieldsProps<T> & { readonly bookedBy: BookedBy }) {
  const registerField = forTrip(register)
  return (
    <FormSection columns={2}>
      <TextField
        label="Dirección de origen"
        autoComplete={bookedBy === 'CUSTOMER' ? 'street-address' : 'off'}
        error={errors.originAddress?.message}
        {...registerField('originAddress')}
      />
      <TextField
        label="Dirección de destino"
        autoComplete="off"
        error={errors.destinationAddress?.message}
        {...registerField('destinationAddress')}
      />
    </FormSection>
  )
}

export function FlightField<T extends WithTrip>({ register, errors }: TripFieldsProps<T>) {
  return (
    <TextField
      label="Código de vuelo (opcional)"
      hint="Por ejemplo, AR1234."
      autoCapitalize="characters"
      error={errors.flightCode?.message}
      {...forTrip(register)('flightCode')}
    />
  )
}

/** Asks for the flight only to who goes to an airport or comes from one. */
export function OptionalFlightField<T extends WithTrip>({
  initiallyShown,
  onHide,
  ...fields
}: TripFieldsProps<T> & {
  readonly initiallyShown: boolean
  /** The flight no longer counts. */
  readonly onHide: () => void
}) {
  const [isShown, setIsShown] = useState(initiallyShown)
  return (
    <div className="flex flex-col gap-3">
      <CheckboxField
        label="Voy o vengo de un aeropuerto"
        checked={isShown}
        onChange={({ target }) => {
          setIsShown(target.checked)
          if (!target.checked) onHide()
        }}
      />
      {isShown && <FlightField {...fields} />}
    </div>
  )
}
