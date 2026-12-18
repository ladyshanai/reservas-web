import { Link } from 'react-router'
import { priceUnit } from '../../catalog'
import type { PublicOffering } from '../../company'
import { formatMoney } from '../../../shared/format/money'
import { Card } from '../../../shared/ui'
import { summarizeSchedules } from '../scheduleSummary'
import { serviceActionFor } from '../serviceActions'

export interface OfferingCardProps {
  readonly offering: PublicOffering
}

/** Fixed price with its unit, or the "from" base price of a quoted service. */
function priceText({ code, pricingMode, price }: PublicOffering): string {
  if (pricingMode === 'QUOTED') {
    return price
      ? `Desde ${formatMoney(price.amount, price.currency)}, a cotizar según tu pedido`
      : 'Precio a cotizar según tu pedido'
  }
  if (!price) return 'Consultá el precio'
  const unit = priceUnit(code)
  return `${formatMoney(price.amount, price.currency)}${unit ? ` ${unit}` : ''}`
}

/** A service as seen by a visitor, with the button that books it. */
export function OfferingCard({ offering }: OfferingCardProps) {
  const action = serviceActionFor(offering.code)
  const lines = summarizeSchedules(offering.schedules)
  const titleId = `offering-${offering.code}`
  return (
    <Card aria-labelledby={titleId} role="article" className="flex flex-col gap-3">
      <div>
        <h2 id={titleId} className="text-lg font-bold">
          {offering.name}
        </h2>
        <p className="font-semibold text-brand">{priceText(offering)}</p>
      </div>
      {offering.travelsWith && (
        <p className="text-sm text-slate-600">Viaja en las salidas de {offering.travelsWith}.</p>
      )}
      {lines.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {lines.map((line) => (
            <li key={line.detail}>
              <span className="first-letter:uppercase inline-block">{line.days}</span>
              <span className="text-slate-600"> · {line.detail}</span>
            </li>
          ))}
        </ul>
      )}
      {action && (
        <Link
          to={action.path}
          className="flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {action.label}
        </Link>
      )}
    </Card>
  )
}
