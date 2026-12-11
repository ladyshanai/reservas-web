import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../shared/forms/applyFieldErrors'
import { parseAmount } from '../../../shared/forms/fieldRules'
import { Alert, Button, TextField } from '../../../shared/ui'
import { useQuoteParcel } from '../hooks/useAdmin'
import { parcelQuoteSchema, type ParcelQuoteValues } from '../schemas'

export function ParcelQuoteForm({
  parcelId,
  currentPrice,
}: {
  readonly parcelId: number
  readonly currentPrice: number | null
}) {
  const quote = useQuoteParcel(parcelId)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ParcelQuoteValues>({
    resolver: zodResolver(parcelQuoteSchema),
    defaultValues: { price: currentPrice === null ? '' : String(currentPrice) },
  })

  const onSubmit = handleSubmit(({ price }) =>
    quote.mutate(parseAmount(price), {
      onError: (error) => applyFieldErrors(error, ['price'], setError),
    }),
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
      <Button type="submit" isLoading={quote.isPending}>
        {currentPrice === null ? 'Enviar cotización' : 'Corregir cotización'}
      </Button>
    </form>
  )
}
