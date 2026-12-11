import { Link } from 'react-router'
import type { PublicOffering } from '../../company'
import { formatMoney } from '../../../shared/format/money'
import type { RedirectState } from '../../../shared/routing/safeRedirect'
import { Card } from '../../../shared/ui'
import { summarizeSchedules } from '../scheduleSummary'
import { serviceActionFor } from '../serviceActions'
import { REGISTER_PATH } from '../../auth'

export interface OfferingCardProps {
  readonly offering: PublicOffering
}

function priceText({ pricingMode, price }: PublicOffering): string {
  if (pricingMode === 'QUOTED') return 'Precio a cotizar según tu pedido'
  return price ? `${formatMoney(price.amount, price.currency)} por lugar` : 'Consultá el precio'
}

/** A service as seen by a visitor. Booking needs an account, so the button starts at sign-up. */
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
          to={REGISTER_PATH}
          state={{ from: action.path } satisfies RedirectState}
          className="flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {action.label}
        </Link>
      )}
    </Card>
  )
}
