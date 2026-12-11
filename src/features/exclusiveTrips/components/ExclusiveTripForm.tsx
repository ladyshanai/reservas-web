import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { formatLongDate } from '../../../shared/format/dates'
import { Alert, Button, RadioGroupField, TextField } from '../../../shared/ui'
import { useCreateExclusiveTrip } from '../hooks/useExclusiveTrips'
import { TRIP_DIRECTION_LABELS } from '../labels'
import { exclusiveTripSchema, type ExclusiveTripFormValues } from '../schemas'
import type { AvailableDay, ExclusiveTrip } from '../types'

export interface ExclusiveTripFormProps {
  readonly day: AvailableDay
  readonly onRequested: (trip: ExclusiveTrip) => void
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
] as const

export function ExclusiveTripForm({ day, onRequested }: ExclusiveTripFormProps) {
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
    },
  })

  const onSubmit = handleSubmit(({ flightCode, ...values }) => {
    createTrip.mutate(
      { date: day.date, ...values, flightCode: flightCode || undefined },
      {
        onSuccess: onRequested,
        onError: (error) => applyFieldErrors(error, SERVER_FIELDS, setError),
      },
    )
  })

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <h2 className="text-lg font-bold">Viaje exclusivo, {formatLongDate(day.date)}</h2>
      {createTrip.isError && <Alert tone="error">{createTrip.error.message}</Alert>}
      <RadioGroupField
        legend="¿Qué necesitás?"
        options={DIRECTION_OPTIONS}
        error={errors.direction?.message}
        {...register('direction')}
      />
      <TextField
        label="Horario deseado"
        type="time"
        hint="La empresa te confirma el horario al cotizar."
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
      <TextField
        label="Código de vuelo (opcional)"
        hint="Solo si vas o venís del aeropuerto, por ejemplo AR1234."
        autoCapitalize="characters"
        error={errors.flightCode?.message}
        {...register('flightCode')}
      />
      <p className="text-sm text-slate-600">
        La empresa te va a pasar el precio. El día queda reservado para vos cuando lo aceptes.
      </p>
      <Button type="submit" isLoading={createTrip.isPending}>
        Pedir cotización
      </Button>
    </form>
  )
}
