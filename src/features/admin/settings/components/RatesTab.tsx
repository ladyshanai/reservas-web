import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { parseAmount } from '../../../../shared/forms/fieldRules'
import { formatLongDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import { useToday } from '../../../../shared/hooks/useToday'
import { Alert, Button, Card, SelectField, TextField } from '../../../../shared/ui'
import { classNames } from '../../../../shared/ui/classNames'
import { useOfferings, type Offering } from '../../../catalog'
import { useCreateRate, useRateHistory } from '../hooks/useSettings'
import { amountLabelFor, rateOptionsFor, type RateOption } from '../rateOptions'
import { rateSchema, type RateValues } from '../schemas'
import type { Rate } from '../types'

/** The rate in force today is the newest one that already started (rates come newest first). */
function currentRateId(rates: readonly Rate[], today: string): number | null {
  return rates.find((rate) => rate.validFrom <= today)?.id ?? null
}

function ServicePicker({
  offerings,
  value,
  onChange,
}: {
  readonly offerings: readonly Offering[]
  readonly value: number
  readonly onChange: (offeringId: number) => void
}) {
  return (
    <div role="group" aria-label="Servicio" className="flex flex-wrap gap-2">
      {offerings.map((offering) => (
        <button
          key={offering.id}
          type="button"
          aria-pressed={offering.id === value}
          onClick={() => onChange(offering.id)}
          className={classNames(
            'min-h-11 rounded-lg px-3 font-semibold',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
            offering.id === value
              ? 'bg-brand text-white'
              : 'border border-brand bg-white text-brand',
          )}
        >
          {offering.name}
        </button>
      ))}
    </div>
  )
}

function RateHistory({
  option,
  rates,
  today,
}: {
  readonly option: RateOption
  readonly rates: readonly Rate[]
  readonly today: string
}) {
  const currentId = currentRateId(rates, today)
  return (
    <section aria-label={option.label ?? undefined} className="flex flex-col gap-1">
      {option.label && <h3 className="font-semibold">{option.label}</h3>}
      {rates.length === 0 && <p className="text-slate-600">Sin precio cargado.</p>}
      <ul className="flex flex-col gap-1">
        {rates.map((rate) => (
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
    </section>
  )
}

function NewRateForm({ offering }: { readonly offering: Offering }) {
  const today = useToday()
  const create = useCreateRate(offering.id)
  const options = rateOptionsFor(offering)
  const schema = useMemo(() => rateSchema(today), [today])
  const emptyValues = { variant: options[0].variant, amount: '', validFrom: today }
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<RateValues>({ resolver: zodResolver(schema), defaultValues: emptyValues })

  const onSubmit = handleSubmit(({ variant, amount, validFrom }) =>
    create.mutate(
      { variant, amount: parseAmount(amount), validFrom },
      {
        onSuccess: () => reset({ ...emptyValues, variant }),
        onError: (error) => applyFieldErrors(error, ['variant', 'amount', 'validFrom'], setError),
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
      {options.length > 1 && (
        <SelectField
          label="Tamaño"
          options={options.map((option) => ({
            value: option.variant,
            label: option.label ?? option.variant,
          }))}
          error={errors.variant?.message}
          {...register('variant')}
        />
      )}
      <TextField
        label={amountLabelFor(offering)}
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

/** Prices of every service: one per date, or one per parcel size (base price to quote). */
export function RatesTab() {
  const today = useToday()
  const offerings = useOfferings()
  const [chosenId, setChosenId] = useState<number | null>(null)
  const offering =
    offerings.data?.find((item) => item.id === chosenId) ?? offerings.data?.[0] ?? null
  const rates = useRateHistory(offering?.id ?? null)

  return (
    <div className="flex flex-col gap-4">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data && offering && (
        <ServicePicker offerings={offerings.data} value={offering.id} onChange={setChosenId} />
      )}
      {offering && (
        <>
          <Card>
            <div className="flex flex-col gap-3">
              <div>
                <h2 className="text-lg font-bold">{amountLabelFor(offering)}</h2>
                <p className="text-sm text-slate-600">
                  {offering.pricingMode === 'FIXED'
                    ? 'Se cobra al reservar. Sin precio vigente no se puede reservar.'
                    : 'Es una referencia para el cliente: cada pedido lo seguís cotizando vos.'}
                </p>
              </div>
              {rates.isPending && <p className="text-slate-600">Cargando precios…</p>}
              {rates.isError && <Alert tone="error">{rates.error.message}</Alert>}
              {rates.data &&
                rateOptionsFor(offering).map((option) => (
                  <RateHistory
                    key={option.variant}
                    option={option}
                    rates={rates.data.filter((rate) => rate.variant === option.variant)}
                    today={today}
                  />
                ))}
            </div>
          </Card>
          <Card>
            <NewRateForm key={offering.id} offering={offering} />
          </Card>
        </>
      )}
    </div>
  )
}
