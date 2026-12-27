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
  /** What is charged while there is none of these: the price of every route. */
  readonly fallback?: Rate | null
  readonly today: string
}

/** One price at a glance: what is charged today and what comes next. */
export function RateSummary({ option, rates, fallback = null, today }: RateSummaryProps) {
  const { current, upcoming } = rateTimeline(rates, today)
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
        ) : fallback ? (
          <>
            <p className="text-3xl font-semibold tracking-tight text-ink">
              {formatMoney(fallback.amount, fallback.currency)}
            </p>
            <span className="text-sm text-ink-muted">Usa el precio de todos los recorridos</span>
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
                <span className="text-ink-muted">Desde el {formatShortDate(rate.validFrom)}</span>
                <span className="font-semibold text-ink">
                  {formatMoney(rate.amount, rate.currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
