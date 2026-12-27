import { ArrowRight, CalendarDays } from 'lucide-react'
import { Link } from 'react-router'
import { priceUnit } from '../../catalog'
import type { PublicOffering } from '../../company'
import { serviceOf } from '../../services'
import { formatMoney } from '../../../shared/format/money'
import { classNames } from '../../../shared/ui/classNames'

export interface OfferingCardProps {
  readonly offering: PublicOffering
  /** Days of the week it usually runs, e.g. "lunes a viernes"; null when they are not known. */
  readonly days: string | null
}

/**
 * A service as seen by a visitor. The whole card is one link, the action, stretched over it: any
 * point books, and it is read only once. A compact row on phones; from lg, a column with a button.
 */
export function OfferingCard({ offering, days }: OfferingCardProps) {
  const service = serviceOf(offering.code)
  const title = service?.title ?? offering.name
  const description = offering.description ?? service?.description
  const titleId = `offering-${offering.code}`
  const Icon = service?.icon
  return (
    <article
      aria-labelledby={titleId}
      className={classNames(
        'group relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 rounded-xl border border-line bg-surface px-4 py-3.5 shadow-sm transition-[border-color,box-shadow,background-color]',
        'md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-4 md:p-5',
        'lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-[auto_1fr_auto_auto] lg:gap-y-4 lg:p-6',
        service &&
          'hover:border-brand hover:shadow-md has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-brand has-[a:active]:bg-brand-soft',
      )}
    >
      <span
        className={classNames(
          'row-span-3 flex size-11 items-center justify-center rounded-lg bg-brand-soft text-brand md:self-center lg:row-span-1 lg:size-12',
          !Icon && 'invisible',
        )}
      >
        {Icon && <Icon aria-hidden className="size-6" />}
      </span>
      <div className="flex min-w-0 flex-col lg:min-h-12 lg:justify-center">
        {!isSaidBy(title, offering.name) && (
          <p className="text-sm font-medium wrap-anywhere text-ink-muted">{offering.name}</p>
        )}
        <h2
          id={titleId}
          className="text-lg/6 font-semibold tracking-tight wrap-anywhere text-pretty lg:text-xl/7"
        >
          {title}
        </h2>
      </div>
      <p className="col-start-2 text-[0.9375rem]/5.5 wrap-anywhere text-pretty text-ink-muted lg:col-span-2 lg:col-start-1 lg:text-base">
        {description}
      </p>
      <div className="col-start-2 flex min-w-0 flex-col gap-0.5 lg:col-span-2 lg:col-start-1 lg:gap-1.5 lg:border-t lg:border-line lg:pt-4">
        <Price offering={offering} />
        {days && (
          <p className="flex items-start gap-1.5 text-sm text-ink-muted">
            <CalendarDays aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span className="block first-letter:uppercase">{days}</span>
          </p>
        )}
      </div>
      {service && (
        <Link
          to={service.bookingPath}
          className={classNames(
            'col-start-2 flex items-center justify-between gap-2 pt-0.5 font-semibold text-brand outline-none after:absolute after:inset-0 after:rounded-xl',
            'md:col-start-3 md:row-span-3 md:row-start-1 md:min-h-12 md:w-60 md:justify-center md:self-center md:rounded-lg md:bg-brand md:px-4 md:py-0 md:text-on-brand md:transition-colors md:group-hover:bg-brand-hover md:active:bg-brand-active',
            'lg:col-span-2 lg:col-start-1 lg:row-span-1 lg:row-start-auto lg:w-full',
          )}
        >
          {service.bookingLabel}
          <ArrowRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}
    </article>
  )
}

/** The name the company gave to the service only goes over the title when it adds something. */
function isSaidBy(title: string, name: string): boolean {
  return title.toLowerCase().includes(name.toLowerCase())
}

/** Fixed price with its unit, "from" the lowest if it depends on the route; a quoted service has none until it is asked for. */
function Price({ offering }: { readonly offering: PublicOffering }) {
  const { code, pricingMode, price, priceVaries } = offering
  if (pricingMode === 'QUOTED' || !price) {
    return (
      <p className="font-semibold lg:text-lg/8">
        {pricingMode === 'QUOTED' ? 'A cotizar según tu pedido' : 'Consultá el precio'}
      </p>
    )
  }
  return (
    <p className="font-semibold">
      {priceVaries && 'Desde '}
      <span className="lg:text-2xl lg:font-bold">
        {formatMoney(price.amount, price.currency)}
      </span>{' '}
      <span className="lg:font-normal lg:text-ink-muted">{priceUnit(code)}</span>
    </p>
  )
}
