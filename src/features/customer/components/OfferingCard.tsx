import { ArrowRight, CalendarDays, Info } from 'lucide-react'
import { priceUnit } from '../../catalog'
import type { PublicOffering } from '../../company'
import { serviceOf } from '../../services'
import { formatMoney } from '../../../shared/format/money'
import { ButtonLink, Card } from '../../../shared/ui'
import { summarizeSchedules } from '../scheduleSummary'

export interface OfferingCardProps {
  readonly offering: PublicOffering
}

/** Fixed price with its unit ("from" the lowest if it depends on the route), or the base one of a quoted service. */
function priceText({ code, pricingMode, price, priceVaries }: PublicOffering): string {
  if (pricingMode === 'QUOTED') {
    return price
      ? `Desde ${formatMoney(price.amount, price.currency)}, a cotizar según tu pedido`
      : 'Precio a cotizar según tu pedido'
  }
  if (!price) return 'Consultá el precio'
  const unit = priceUnit(code)
  const amount = formatMoney(price.amount, price.currency)
  return `${priceVaries ? 'Desde ' : ''}${amount}${unit ? ` ${unit}` : ''}`
}

/** A service as seen by a visitor, with the button that books it. */
export function OfferingCard({ offering }: OfferingCardProps) {
  const service = serviceOf(offering.code)
  const lines = summarizeSchedules(offering.schedules)
  const titleId = `offering-${offering.code}`
  const Icon = service?.icon
  return (
    <Card
      aria-labelledby={titleId}
      role="article"
      padding="lg"
      className="flex flex-col gap-4 transition-shadow hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Icon aria-hidden className="size-5" />
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id={titleId} className="text-lg font-semibold tracking-tight">
            {offering.name}
          </h2>
          <p className="text-sm font-semibold text-brand">{priceText(offering)}</p>
        </div>
      </div>
      {lines.length > 0 && (
        <ul className="flex flex-col gap-1.5 text-sm">
          {lines.map((line) => (
            <li key={line.detail} className="flex items-start gap-2">
              <CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-muted" />
              <span>
                <span className="inline-block first-letter:uppercase">{line.days}</span>
                <span className="text-ink-muted"> · {line.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {offering.travelsWith && (
        <p className="flex items-start gap-2 text-sm text-ink-muted">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          Viaja en las salidas de {offering.travelsWith}.
        </p>
      )}
      {service && (
        <ButtonLink
          to={service.bookingPath}
          fullWidth
          trailingIcon={ArrowRight}
          className="mt-auto"
        >
          {service.bookingLabel}
        </ButtonLink>
      )}
    </Card>
  )
}
