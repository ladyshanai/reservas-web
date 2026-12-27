import { zodResolver } from '@hookform/resolvers/zod'
import { Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { applyFieldErrors } from '../../../../shared/forms/applyFieldErrors'
import { Alert, Button, Card, CardHeader, TextField } from '../../../../shared/ui'
import { OFFERING_CODES } from '../../../catalog'
import type { AdminOffering, OfferingBookingRules } from '../../types'
import { useUpdateOfferingRules } from '../hooks/useSettings'
import { offeringRulesSchema } from '../schemas'

export interface OfferingRulesCardProps {
  readonly offering: AdminOffering
  readonly rules: OfferingBookingRules
  /** Services that travel on its departures, so they follow its days and notice. */
  readonly followers: readonly AdminOffering[]
}

export function OfferingRulesCard({ offering, rules, followers }: OfferingRulesCardProps) {
  const update = useUpdateOfferingRules(offering)
  const titleId = `rules-${offering.id}`
  const isExclusive = offering.code === OFFERING_CODES.EXCLUSIVE
  const hasSeats = offering.code === OFFERING_CODES.DOOR_TO_DOOR
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<OfferingBookingRules>({
    resolver: zodResolver(offeringRulesSchema),
    defaultValues: rules,
  })

  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: () => reset(values),
      onError: (error) =>
        applyFieldErrors(error, ['windowDays', 'minNoticeHours', 'maxSeats'], setError),
    }),
  )

  return (
    <Card role="region" aria-labelledby={titleId}>
      <CardHeader title={offering.name} titleId={titleId} description={followersText(followers)} />
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {update.isError && <Alert tone="error">{update.error.message}</Alert>}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <TextField
            type="number"
            inputMode="numeric"
            label="Días hacia adelante"
            hint="Entre 1 y 90. Si achicás los días, las reservas que ya hay más lejos no cambian."
            error={errors.windowDays?.message}
            {...register('windowDays', { valueAsNumber: true })}
          />
          <TextField
            type="number"
            inputMode="numeric"
            label="Horas de anticipación para reservar"
            hint={
              isExclusive
                ? 'Entre 0 y 72. Nunca se reserva para el mismo día.'
                : 'Entre 0 y 72. Con 0, se reserva hasta que sale.'
            }
            error={errors.minNoticeHours?.message}
            {...register('minNoticeHours', { valueAsNumber: true })}
          />
          {/* Parcels take none, and the passengers of an exclusive trip are limited by its day. */}
          {hasSeats && (
            <TextField
              type="number"
              inputMode="numeric"
              label="Lugares por reserva"
              hint="Entre 1 y 10."
              error={errors.maxSeats?.message}
              {...register('maxSeats', { valueAsNumber: true })}
            />
          )}
        </div>
        <div className="flex justify-end">
          <Button type="submit" icon={Save} isLoading={update.isPending}>
            Guardar reglas
          </Button>
        </div>
      </form>
    </Card>
  )
}

function followersText(followers: readonly AdminOffering[]): string | undefined {
  if (followers.length === 0) return undefined
  const names = followers.map(({ name }) => `«${name}»`).join(' y ')
  return `Los días y la anticipación también valen para ${names}.`
}
