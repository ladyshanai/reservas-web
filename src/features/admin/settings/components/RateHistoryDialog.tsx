import { formatShortDate } from '../../../../shared/format/dates'
import { formatMoney } from '../../../../shared/format/money'
import { Badge, EmptyState, Modal, type BadgeTone } from '../../../../shared/ui'
import { History } from 'lucide-react'
import { rateHistory, type RateState } from '../rateTimeline'
import { rateOptionsFor } from '../rateOptions'
import type { Offering } from '../../../catalog'
import { ALL_ROUTES } from '../routeOptions'
import type { Rate, Route } from '../types'

export interface RateHistoryDialogProps {
  readonly offering: Offering
  readonly rates: readonly Rate[]
  /** Every route, to name the ones with their own price. */
  readonly routes: readonly Route[]
  readonly today: string
  readonly isOpen: boolean
  readonly onClose: () => void
}

const STATES: Record<RateState, { readonly label: string; readonly tone: BadgeTone }> = {
  upcoming: { label: 'Programado', tone: 'brand' },
  current: { label: 'Vigente', tone: 'success' },
  past: { label: 'Histórico', tone: 'neutral' },
}

const CELL_CLASSES = 'py-2.5 pr-3 last:pr-0'

/** Every price a service had, has and will have, the newest first. */
export function RateHistoryDialog({
  offering,
  rates,
  routes,
  today,
  isOpen,
  onClose,
}: RateHistoryDialogProps) {
  const options = rateOptionsFor(offering)
  const hasOptions = options.length > 1
  const hasRoutes = rates.some(({ routeId }) => routeId !== null)
  const routeOf = (routeId: number | null) =>
    routes.find(({ id }) => id === routeId)?.name ?? ALL_ROUTES
  const labelOf = (variant: string) =>
    options.find((option) => option.variant === variant)?.label ?? variant

  return (
    <Modal
      isOpen={isOpen}
      title="Historial de precios"
      description={offering.name}
      onClose={onClose}
    >
      {rates.length === 0 ? (
        <EmptyState isCompact icon={History} title="Todavía no hay precios cargados." />
      ) : (
        <table className="w-full text-left text-sm text-ink">
          <caption className="sr-only">Precios de {offering.name}</caption>
          <thead className="border-b border-line text-xs text-ink-muted">
            <tr>
              <th scope="col" className={`${CELL_CLASSES} font-medium`}>
                {hasOptions ? 'Tamaño y fecha' : 'Desde'}
              </th>
              <th scope="col" className={`${CELL_CLASSES} text-right font-medium`}>
                Precio
              </th>
              <th scope="col" className={`${CELL_CLASSES} text-right font-medium`}>
                Estado
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rateHistory(rates, today).map(({ rate, state }) => (
              <tr key={rate.id}>
                <td className={CELL_CLASSES}>
                  {hasOptions && <span className="block font-medium">{labelOf(rate.variant)}</span>}
                  {hasRoutes && <span className="block">{routeOf(rate.routeId)}</span>}
                  <span className="tabular-nums">{formatShortDate(rate.validFrom)}</span>
                </td>
                <td className={`${CELL_CLASSES} text-right font-semibold tabular-nums`}>
                  {formatMoney(rate.amount, rate.currency)}
                </td>
                <td className={`${CELL_CLASSES} text-right`}>
                  <Badge tone={STATES[state].tone}>{STATES[state].label}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Modal>
  )
}
