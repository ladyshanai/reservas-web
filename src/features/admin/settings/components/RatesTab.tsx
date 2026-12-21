import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { parseAmount } from '../../../../shared/forms/fieldRules'
import { formatShortDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import { useToday } from '../../../../shared/hooks/useToday'
import {
  Alert,
  Button,
  Card,
  CardHeader,
  FormSection,
  SelectField,
  Spinner,
  TextField,
} from '../../../../shared/ui'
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
            'focus-ring min-h-11 rounded-lg border px-4 text-sm font-medium transition-colors',
            offering.id === value
              ? 'border-brand bg-brand-soft text-brand ring-1 ring-brand'
              : 'border-line-strong bg-surface text-ink hover:border-ink-muted',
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
    <section aria-label={option.label ?? undefined} className="flex flex-col gap-2">
      {option.label && <h3 className="text-sm font-semibold text-ink">{option.label}</h3>}
      {rates.length === 0 && <p className="text-sm text-ink-muted">Sin precio cargado.</p>}
      {rates.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-lg border border-line">
          {rates.map((rate) => (
            <li
              key={rate.id}
              className={classNames(
                'flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm',
                rate.id === currentId && 'bg-success-soft',
              )}
            >
              <span className="text-ink-muted">Desde el {formatShortDate(rate.validFrom)}</span>
              <span
                className={classNames(
                  'font-semibold',
                  rate.id === currentId ? 'text-success-ink' : 'text-ink',
                )}
              >
                {formatMoney(rate.amount, rate.currency)}
                {rate.id === currentId && ' (vigente)'}
                {rate.validFrom > today && ' (próximo)'}
              </span>
            </li>
          ))}
        </ul>
      )}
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
    <form className="flex flex-col gap-5" onSubmit={onSubmit} noValidate>
      <CardHeader
        title="Cargar precio nuevo"
        description="Los precios no se editan: para corregir uno, cargá otro. Las reservas ya hechas mantienen su precio."
      />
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
      <FormSection columns={2}>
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
      </FormSection>
      <div className="flex justify-end border-t border-line pt-4">
        <Button type="submit" icon={Save} isLoading={create.isPending}>
          Guardar precio
        </Button>
      </div>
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
    <div className="flex flex-col gap-6">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data && offering && (
        <ServicePicker offerings={offerings.data} value={offering.id} onChange={setChosenId} />
      )}
      {offering && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Card padding="lg">
            <CardHeader
              title={amountLabelFor(offering)}
              description={
                offering.pricingMode === 'FIXED'
                  ? 'Se cobra al reservar. Sin precio vigente no se puede reservar.'
                  : 'Es una referencia para el cliente: cada pedido lo seguís cotizando vos.'
              }
            />
            <div className="flex flex-col gap-4">
              {rates.isPending && <Spinner label="Cargando precios…" />}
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
          <Card padding="lg">
            <NewRateForm key={offering.id} offering={offering} />
          </Card>
        </div>
      )}
    </div>
  )
}
