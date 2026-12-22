import { useState } from 'react'
import { useToday } from '../../../../shared/hooks/useToday'
import { Alert, CardHeader, Spinner } from '../../../../shared/ui'
import { classNames } from '../../../../shared/ui/classNames'
import { useOfferings } from '../../../catalog'
import { useRateHistory } from '../hooks/useSettings'
import { amountLabelFor, rateOptionsFor } from '../rateOptions'
import { NewRateForm } from './NewRateForm'
import { OfferingSelect } from './OfferingSelect'
import { RateSummary } from './RateSummary'
import { SettingsColumns } from './SettingsColumns'

/** Prices of every service: one per date, or one per parcel size (base price to quote). */
export function RatesTab() {
  const today = useToday()
  const offerings = useOfferings()
  const [chosenId, setChosenId] = useState<number | null>(null)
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
            </>
          }
          form={<NewRateForm key={offering.id} offering={offering} />}
        />
      )}
    </div>
  )
}
