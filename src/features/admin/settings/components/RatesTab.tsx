import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { parseAmount } from '../../../../shared/forms/fieldRules'
import { formatLongDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import { useToday } from '../../../../shared/hooks/useToday'
import { Alert, Button, Card, TextField } from '../../../../shared/ui'
import { useFixedPriceOfferings } from '../../../catalog'
import { useCreateRate, useRateHistory } from '../hooks/useSettings'
import { rateSchema, type RateValues } from '../schemas'
import type { Rate } from '../types'
import { OfferingSelect } from './OfferingSelect'

/** The rate in force today is the newest one that already started. */
function currentRateId(rates: readonly Rate[], today: string): number | null {
  return rates.find((rate) => rate.validFrom <= today)?.id ?? null
}

function NewRateForm({ offeringId }: { readonly offeringId: number }) {
  const today = useToday()
  const create = useCreateRate(offeringId)
  const schema = useMemo(() => rateSchema(today), [today])
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<RateValues>({
    resolver: zodResolver(schema),
    defaultValues: { amount: '', validFrom: today },
  })

  const onSubmit = handleSubmit(({ amount, validFrom }) =>
    create.mutate(
      { amount: parseAmount(amount), validFrom },
      {
        onSuccess: () => reset({ amount: '', validFrom: today }),
        onError: (error) => applyFieldErrors(error, ['amount', 'validFrom'], setError),
      },
    ),
  )

  return (
    <form className="flex flex-col gap-3" onSubmit={onSubmit} noValidate>
      <h2 className="text-lg font-bold">Cargar precio nuevo</h2>
      <p className="text-sm text-slate-600">
        Los precios no se editan: para corregir uno, cargá otro. Las reservas ya hechas mantienen su
        precio.
      </p>
      {create.isError && <Alert tone="error">{create.error.message}</Alert>}
      {create.isSuccess && <Alert tone="success">Precio cargado.</Alert>}
      <TextField
        label="Precio por lugar"
        inputMode="decimal"
        error={errors.amount?.message}
        {...register('amount')}
      />
      <TextField
        label="Vale desde"
        type="date"
        min={today}
        error={errors.validFrom?.message}
        {...register('validFrom')}
      />
      <Button type="submit" isLoading={create.isPending}>
        Guardar precio
      </Button>
    </form>
  )
}

export function RatesTab() {
  const today = useToday()
  const offerings = useFixedPriceOfferings()
  const [chosenId, setChosenId] = useState<number | null>(null)
  const offeringId = chosenId ?? offerings.data?.[0]?.id ?? null
  const rates = useRateHistory(offeringId)
  const currentId = rates.data ? currentRateId(rates.data, today) : null

  return (
    <div className="flex flex-col gap-4">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data && offerings.data.length > 1 && (
        <OfferingSelect offerings={offerings.data} value={offeringId} onChange={setChosenId} />
      )}
      {offeringId !== null && (
        <>
          <Card>
            <h2 className="mb-2 text-lg font-bold">Precios</h2>
            {rates.isPending && <p className="text-slate-600">Cargando precios…</p>}
            {rates.isError && <Alert tone="error">{rates.error.message}</Alert>}
            {rates.data?.length === 0 && (
              <p className="text-slate-600">Todavía no hay precios: no se puede reservar.</p>
            )}
            <ul className="flex flex-col gap-1">
              {rates.data?.map((rate) => (
                <li key={rate.id} className="flex flex-wrap justify-between gap-2">
                  <span>Desde el {formatLongDate(rate.validFrom)}</span>
                  <span className="font-semibold">
                    {formatMoney(rate.amount, rate.currency)}
                    {rate.id === currentId && ' (vigente)'}
                    {rate.validFrom > today && ' (próximo)'}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <NewRateForm key={offeringId} offeringId={offeringId} />
          </Card>
        </>
      )}
    </div>
  )
}
