import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { parseAmount } from '../../../shared/forms/fieldRules'
import { formatMoney } from '../../../shared/format/money'
import { Alert, Button, TextField } from '../../../shared/ui'
import { useQuoteParcel } from '../hooks/useAdmin'
import { parcelQuoteSchema, type ParcelQuoteValues } from '../schemas'

export interface ParcelQuoteFormProps {
  readonly parcelId: number
  readonly currentPrice: number | null
  /** Base price loaded for the parcel's size and date: the starting point of a new quote. */
  readonly basePrice: number | null
}

export function ParcelQuoteForm({ parcelId, currentPrice, basePrice }: ParcelQuoteFormProps) {
  const quote = useQuoteParcel(parcelId)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ParcelQuoteValues>({
    resolver: zodResolver(parcelQuoteSchema),
    defaultValues: { price: String(currentPrice ?? basePrice ?? '') },
  })

  const onSubmit = handleSubmit(({ price }) =>
    quote.mutate(parseAmount(price), {
      onError: (error) => applyFieldErrors(error, ['price'], setError),
    }),
  )

  return (
    <form className="flex flex-col gap-3 sm:flex-row sm:items-start" onSubmit={onSubmit} noValidate>
      {quote.isError && <Alert tone="error">{quote.error.message}</Alert>}
      <div className="sm:flex-1">
        <TextField
          label="Precio"
          inputMode="decimal"
          hint={basePrice === null ? undefined : `Precio base: ${formatMoney(basePrice)}`}
          error={errors.price?.message}
          {...register('price')}
        />
      </div>
      <Button type="submit" className="sm:mt-7" isLoading={quote.isPending}>
        {currentPrice === null ? 'Enviar cotización' : 'Corregir cotización'}
      </Button>
    </form>
  )
}
