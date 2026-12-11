import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { parseAmount } from '../../../shared/forms/fieldRules'
import { formatTime } from '../../../shared/format/dates'
import { Alert, Button, TextField } from '../../../shared/ui'
import type { ExclusiveTrip } from '../../exclusiveTrips'
import { useQuoteExclusiveTrip } from '../hooks/useAdmin'
import { tripQuoteSchema, type TripQuoteValues } from '../schemas'

/** Price and agreed time; the time starts as the one the customer asked for. */
export function TripQuoteForm({ trip }: { readonly trip: ExclusiveTrip }) {
  const quote = useQuoteExclusiveTrip(trip.id)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TripQuoteValues>({
    resolver: zodResolver(tripQuoteSchema),
    defaultValues: {
      price: trip.quotedPrice === null ? '' : String(trip.quotedPrice),
      agreedTime: formatTime(trip.agreedTime ?? trip.requestedTime),
    },
  })

  const onSubmit = handleSubmit(({ price, agreedTime }) =>
    quote.mutate(
      { price: parseAmount(price), agreedTime },
      { onError: (error) => applyFieldErrors(error, ['price', 'agreedTime'], setError) },
    ),
  )

  return (
    <form className="flex flex-col gap-2" onSubmit={onSubmit} noValidate>
      {quote.isError && <Alert tone="error">{quote.error.message}</Alert>}
      <TextField
        label="Precio"
        inputMode="decimal"
        error={errors.price?.message}
        {...register('price')}
      />
      <TextField
        label="Hora acordada"
        type="time"
        error={errors.agreedTime?.message}
        {...register('agreedTime')}
      />
      <Button type="submit" isLoading={quote.isPending}>
        {trip.quotedPrice === null ? 'Enviar cotización' : 'Corregir cotización'}
      </Button>
    </form>
  )
}
