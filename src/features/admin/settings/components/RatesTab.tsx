import { History } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useToday } from '../../../../shared/hooks/useToday'
import { Alert, Button, CardHeader, Spinner } from '../../../../shared/ui'
import { classNames } from '../../../../shared/ui/classNames'
import { useOfferings } from '../../../catalog'
import { useRateHistory } from '../hooks/useSettings'
import { OFFERING_PARAM } from '../paths'
import { amountLabelFor, rateOptionsFor } from '../rateOptions'
import { NewRateForm } from './NewRateForm'
import { OfferingSelect } from './OfferingSelect'
import { RateHistoryDialog } from './RateHistoryDialog'
import { RateSummary } from './RateSummary'
import { SettingsColumns } from './SettingsColumns'

/** Prices of every service: one per date, or one per parcel size (base price to quote). */
export function RatesTab() {
  const today = useToday()
  const offerings = useOfferings()
  const [searchParams] = useSearchParams()
  // A link may come with the service to show (?servicio=2).
  const [chosenId, setChosenId] = useState(() => Number(searchParams.get(OFFERING_PARAM)))
  const [isHistoryOpen, setHistoryOpen] = useState(false)
  const offering =
    offerings.data?.find((item) => item.id === chosenId) ?? offerings.data?.[0] ?? null
  const rates = useRateHistory(offering?.id ?? null)
  const options = offering ? rateOptionsFor(offering) : []

  return (
    <div className="flex flex-col gap-4">
      {offerings.isError && <Alert tone="error">{offerings.error.message}</Alert>}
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
                      rates={rates.data.filter((rate) => rate.variant === option.variant)}
                      today={today}
                    />
                  ))}
                </div>
              )}
              <RateHistoryDialog
                offering={offering}
                rates={rates.data ?? []}
                today={today}
                isOpen={isHistoryOpen}
                onClose={() => setHistoryOpen(false)}
              />
            </>
          }
          form={<NewRateForm key={offering.id} offering={offering} />}
        />
      )}
    </div>
  )
}
