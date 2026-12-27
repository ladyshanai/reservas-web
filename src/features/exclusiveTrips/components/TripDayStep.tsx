import type { UseFormReturn } from 'react-hook-form'
import { DayStep, type DayStepProps } from '../../../shared/booking/DayStep'
import { formatDayTitle } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { Alert, OptionCardGroup, TimeField } from '../../../shared/ui'
import { rateOn, type OfferingRate } from '../../catalog'
import type { ExclusiveTripFormValues } from '../schemas'
import type { AvailableDay, TripRoute } from '../types'

export interface TripDayStepProps extends Pick<
  DayStepProps,
  'source' | 'date' | 'onDateChange' | 'isLoading' | 'loadError' | 'error'
> {
  readonly form: UseFormReturn<ExclusiveTripFormValues>
  readonly register: UseFormReturn<ExclusiveTripFormValues>['register']
  /** The chosen day, if it is still free. */
  readonly day: AvailableDay | null
  /** The ones to choose from; empty when the company has none. */
  readonly routes: readonly TripRoute[]
  readonly rates: readonly OfferingRate[]
}

/** First step: the day, the route with its price, and the time. */
export function TripDayStep({ form, register, day, routes, rates, ...step }: TripDayStepProps) {
  return (
    <DayStep
      {...step}
      label="Viaje"
      title={step.date ? formatDayTitle(step.date) : 'Recorrido y horario'}
      description={
        step.date
          ? 'El precio es por vehículo, no por pasajero.'
          : 'Elegí un día para ver el precio y poner el horario.'
      }
    >
      {day ? (
        <DayTrip form={form} register={register} day={day} routes={routes} rates={rates} />
      ) : (
        <Alert tone="info">Ese día ya no está disponible. Elegí otro día.</Alert>
      )}
    </DayStep>
  )
}

function DayTrip({
  form,
  register,
  day,
  routes,
  rates,
}: Pick<TripDayStepProps, 'form' | 'register' | 'routes' | 'rates'> & {
  readonly day: AvailableDay
}) {
  const { errors } = form.formState
  const priceOf = (routeId: number | null) => {
    const rate = rateOn(rates, day.date, { routeId })
    return rate && formatMoney(rate.amount, rate.currency)
  }
  const options = routes.map(({ id, name }) => {
    const price = priceOf(id)
    return {
      value: String(id),
      label: name,
      detail: price ?? 'Sin precio',
      isDisabled: price === null,
    }
  })
  const price = routes.length === 0 ? priceOf(null) : null
  const hasPrice =
    routes.length === 0 ? price !== null : options.some((option) => !option.isDisabled)
  if (!hasPrice) {
    return (
      <Alert tone="info">
        Ese día todavía no tiene precio. Probá con otro o consultá a la empresa.
      </Alert>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {routes.length > 0 && (
        <OptionCardGroup
          legend="Recorrido"
          options={options}
          error={errors.routeId?.message}
          {...register('routeId')}
        />
      )}
      {price && (
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-ink-muted">
          Precio del viaje <strong className="text-xl font-semibold text-ink">{price}</strong>
        </p>
      )}
      <TimeField
        label="Horario deseado"
        hint="El horario en que querés salir."
        error={errors.requestedTime?.message}
        {...register('requestedTime')}
      />
    </div>
  )
}
