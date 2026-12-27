import { Alert, Spinner } from '../../../../shared/ui'
import { useOperationalOfferings } from '../../hooks/useAdminOfferings'
import { useBookingRules } from '../hooks/useSettings'
import { CompanyRulesCard } from './CompanyRulesCard'
import { OfferingRulesCard } from './OfferingRulesCard'

/** "Reservas": the rules a booking has to follow, for the whole company and for each service. */
export function BookingRulesTab() {
  const rules = useBookingRules()
  const offerings = useOperationalOfferings()
  const error = rules.error ?? offerings.error

  if (error) return <Alert tone="error">{error.message}</Alert>
  if (!rules.data || !offerings.data) return <Spinner label="Cargando reglas…" />
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Alert tone="info">
        Los cambios valen para las reservas nuevas, las de la web y las que cargás vos. Las que ya
        están hechas siguen como estaban.
      </Alert>
      <CompanyRulesCard rules={rules.data} />
      {offerings.data.map(
        (offering) =>
          offering.bookingRules && (
            <OfferingRulesCard
              key={offering.id}
              offering={offering}
              rules={offering.bookingRules}
              followers={offerings.data.filter(
                ({ baseOfferingId }) => baseOfferingId === offering.id,
              )}
            />
          ),
      )}
    </div>
  )
}
