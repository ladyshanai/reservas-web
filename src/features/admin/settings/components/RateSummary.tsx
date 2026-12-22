import { ChevronDown } from 'lucide-react'
import { formatShortDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import { Badge } from '../../../../shared/ui'
import type { RateOption } from '../rateOptions'
import { rateTimeline } from '../rateTimeline'
import type { Rate } from '../types'

export interface RateSummaryProps {
  readonly option: RateOption
  /** Prices of this option only. */
  readonly rates: readonly Rate[]
  readonly today: string
}

function RateLine({ rate, prefix = '' }: { readonly rate: Rate; readonly prefix?: string }) {
  return (
    <>
      <span className="text-ink-muted">
        {prefix}
        {formatShortDate(rate.validFrom)}
      </span>
      <span className="font-semibold text-ink">{formatMoney(rate.amount, rate.currency)}</span>
    </>
  )
}

/** One price at a glance: what is charged today, what comes next and, folded, what it used to be. */
export function RateSummary({ option, rates, today }: RateSummaryProps) {
  const { current, upcoming, past } = rateTimeline(rates, today)
  return (
    <section
      aria-label={option.label ?? 'Precio'}
      className="flex flex-col gap-3 rounded-lg border border-line p-4"
    >
      <div className="flex flex-col items-start gap-1">
        {option.label && <h3 className="text-sm font-semibold text-ink">{option.label}</h3>}
        {current ? (
          <>
            <p className="text-3xl font-semibold tracking-tight text-ink">
              {formatMoney(current.amount, current.currency)}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Badge tone="success">Vigente</Badge>
              <span className="text-sm text-ink-muted">
                Desde el {formatShortDate(current.validFrom)}
              </span>
            </div>
          </>
        ) : (
          <Badge tone="warning">Sin precio vigente</Badge>
        )}
      </div>
      {upcoming.length > 0 && (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <p className="text-xs font-medium text-ink-muted">Próximos precios</p>
          <ul className="flex flex-col gap-2 text-sm">
            {upcoming.map((rate) => (
              <li key={rate.id} className="flex flex-wrap items-center justify-between gap-x-3">
                <RateLine rate={rate} prefix="Desde el " />
              </li>
            ))}
          </ul>
        </div>
      )}
      {past.length > 0 && (
        <details className="group border-t border-line text-sm">
          <summary className="focus-ring -mb-2 flex min-h-11 cursor-pointer list-none items-center justify-between rounded-lg font-medium text-brand">
            Precios anteriores ({past.length})
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform group-open:rotate-180"
            />
          </summary>
          <ul className="flex flex-col gap-2 pt-1">
            {past.map((rate) => (
              <li key={rate.id} className="flex flex-wrap items-center justify-between gap-x-3">
                <RateLine rate={rate} prefix="Desde el " />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
