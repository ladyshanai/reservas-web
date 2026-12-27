import { History } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useToday } from '../../../../shared/hooks/useToday'
import { Alert, Button, CardHeader, SelectField, Spinner } from '../../../../shared/ui'
import { classNames } from '../../../../shared/ui/classNames'
import { useOperationalOfferings } from '../../hooks/useAdminOfferings'
import { useRoutes } from '../hooks/useRoutes'
import { useRateHistory, useSchedules } from '../hooks/useSettings'
import { OFFERING_PARAM } from '../paths'
import { amountLabelFor, rateOptionsFor } from '../rateOptions'
import { rateTimeline } from '../rateTimeline'
import { ALL_ROUTES, pricedRoutes, routeOptions } from '../routeOptions'
import { NewRateForm } from './NewRateForm'
import { NoServices } from './NoServices'
import { OfferingSelect } from './OfferingSelect'
import { RateHistoryDialog } from './RateHistoryDialog'
import { RateSummary } from './RateSummary'
import { SettingsColumns } from './SettingsColumns'

/**
 * Prices of every service: one per date, or one per parcel size (base price to quote). Each route may
 * have its own.
 */
export function RatesTab() {
  const today = useToday()
  const offerings = useOperationalOfferings()
  const [searchParams] = useSearchParams()
  // A link may come with the service to show (?servicio=2).
  const [chosenId, setChosenId] = useState(() => Number(searchParams.get(OFFERING_PARAM)))
  const [isHistoryOpen, setHistoryOpen] = useState(false)
  const offering =
    offerings.data?.find((item) => item.id === chosenId) ?? offerings.data?.[0] ?? null
  const rates = useRateHistory(offering?.id ?? null)
  const options = offering ? rateOptionsFor(offering) : []
  const allRoutes = useRoutes()
  // Parcels may travel on the departures of another service: those are the routes they go through.
  const schedules = useSchedules(offering?.baseOfferingId ?? offering?.id ?? null)
  const routes = offering ? pricedRoutes(offering, allRoutes.data ?? [], schedules.data ?? []) : []
  const [chosenRouteId, setChosenRouteId] = useState<number | null>(null)
  const route = routes.find(({ id }) => id === chosenRouteId) ?? null
  /** The prices one option has for the chosen route, or for every route. */
  const ratesOf = (variant: string, routeId: number | null) =>
    (rates.data ?? []).filter((rate) => rate.variant === variant && rate.routeId === routeId)

  return (
    <div className="flex flex-col gap-4">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
      {offerings.data?.length === 0 && <NoServices />}
      {offerings.data && offering && (
        <OfferingSelect offerings={offerings.data} value={offering.id} onChange={setChosenId} />
      )}
      {offering && (
        <SettingsColumns
          list={
            <>
              <CardHeader
                title={amountLabelFor(offering)}
                description={
                  offering.pricingMode === 'FIXED'
                    ? 'Se cobra al reservar. Sin precio vigente no se puede reservar.'
                    : 'Es una referencia para el cliente: cada pedido lo seguís cotizando vos.'
                }
                actions={
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={History}
                    disabled={!rates.data}
                    onClick={() => setHistoryOpen(true)}
                  >
                    Ver historial
                  </Button>
                }
              />
              {routes.length > 0 && (
                <div className="mb-4 max-w-sm">
                  <SelectField
                    label="Recorrido"
                    hint="Un recorrido puede tener su propio precio. Si no, usa el de todos."
                    options={routeOptions(routes, ALL_ROUTES)}
                    value={route?.id ?? ''}
                    onChange={({ target }) =>
                      setChosenRouteId(target.value ? Number(target.value) : null)
                    }
                  />
                </div>
              )}
              {allRoutes.isError && <Alert tone="error">{allRoutes.error.message}</Alert>}
              {rates.isPending && <Spinner label="Cargando precios…" />}
              {rates.isError && <Alert tone="error">{rates.error.message}</Alert>}
              {rates.data && (
                <div
                  className={classNames(
                    'grid items-start gap-3',
                    options.length > 1 && '@xl:grid-cols-3',
                  )}
                >
                  {options.map((option) => (
                    <RateSummary
                      key={option.variant}
                      option={option}
                      rates={ratesOf(option.variant, route?.id ?? null)}
                      fallback={route && rateTimeline(ratesOf(option.variant, null), today).current}
                      today={today}
                    />
                  ))}
                </div>
              )}
              <RateHistoryDialog
                offering={offering}
                rates={rates.data ?? []}
                routes={allRoutes.data ?? []}
                today={today}
                isOpen={isHistoryOpen}
                onClose={() => setHistoryOpen(false)}
              />
            </>
          }
          form={
            <NewRateForm
              key={`${offering.id}-${route?.id ?? ''}`}
              offering={offering}
              route={route}
            />
          }
        />
      )}
    </div>
  )
}
