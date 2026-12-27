import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { parseAmount } from '../../../../shared/forms/fieldRules'
import { useToday } from '../../../../shared/hooks/useToday'
import {
  Alert,
  Button,
  CardHeader,
  DateField,
  FormSection,
  MoneyField,
  SelectField,
} from '../../../../shared/ui'
import type { Offering } from '../../../catalog'
import { useCreateRate } from '../hooks/useSettings'
import { amountLabelFor, rateOptionsFor } from '../rateOptions'
import { rateSchema, type RateValues } from '../schemas'
import type { Route } from '../types'

export interface NewRateFormProps {
  readonly offering: Offering
  /** The only route it is for; null for every route without its own price. */
  readonly route: Route | null
}

export function NewRateForm({ offering, route }: NewRateFormProps) {
  const today = useToday()
  const create = useCreateRate(offering.id)
  const options = rateOptionsFor(offering)
  const schema = useMemo(() => rateSchema(today), [today])
  const emptyValues = { variant: options[0].variant, amount: '', validFrom: today }
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<RateValues>({ resolver: zodResolver(schema), defaultValues: emptyValues })

  const onSubmit = handleSubmit(({ variant, amount, validFrom }) =>
    create.mutate(
      { variant, routeId: route?.id, amount: parseAmount(amount), validFrom },
      {
        onSuccess: () => reset({ ...emptyValues, variant }),
        onError: (error) => applyFieldErrors(error, ['variant', 'amount', 'validFrom'], setError),
      },
    ),
  )

  return (
    <form onSubmit={onSubmit} noValidate>
      <CardHeader
        title="Cargar precio nuevo"
        description="Los precios no se editan: para corregir uno, cargá otro. Las reservas ya hechas mantienen el suyo."
      />
      <div className="flex flex-col gap-4">
        {route && (
          <p className="text-sm text-ink">
            Vale solo para <span className="font-semibold">{route.name}</span>. Desde ese día deja
            de usar el precio de todos los recorridos.
          </p>
        )}
        {create.isError && <Alert tone="error">{create.error.message}</Alert>}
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
          <MoneyField
            label={amountLabelFor(offering)}
            error={errors.amount?.message}
            {...register('amount')}
          />
          <Controller
            control={control}
            name="validFrom"
            render={({ field }) => (
              <DateField
                {...field}
                label="Vale desde"
                min={today}
                error={errors.validFrom?.message}
              />
            )}
          />
        </FormSection>
        <div className="flex justify-end">
          <Button type="submit" icon={Save} isLoading={create.isPending}>
            Guardar precio
          </Button>
        </div>
      </div>
    </form>
  )
}
