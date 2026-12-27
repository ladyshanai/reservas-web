import { CalendarDays, Route } from 'lucide-react'
import { useId } from 'react'
import { myBookingPath } from '../../../shared/booking/myBookingLink'
import { StatusBadge } from '../../../shared/booking/StatusBadge'
import { formatBookingCode } from '../../../shared/format/bookingCode'
import { formatDayTitle, formatDeadline, formatTime } from '../../../shared/format/dates'
import { formatMoney } from '../../../shared/format/money'
import { useToday } from '../../../shared/hooks/useToday'
import { ButtonLink, Card, DetailList } from '../../../shared/ui'
import { useTimeToPay } from '../../payments'
import { hasReceipt } from '../../receipts'
import { CUSTOMER_STATUS_LABELS } from '../customerStatus'
import type { MyBooking } from '../types'
import { MyReceipt } from './MyReceipt'

/** One booking of the list: what it is, how it stands and the next thing its customer can do with it. */
export function MyBookingCard({ booking }: { readonly booking: MyBooking }) {
  const titleId = useId()
  const today = useToday()
  const { code, offeringName, date, time, route, status } = booking
  const next = NEXT_STEP[status]
  const isClosing = useTimeToPay(booking) === 'OVER'
  const isMain = next !== undefined && booking.upcoming && !isClosing
  return (
    <Card>
      <article aria-labelledby={titleId} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 flex-col">
            <h3 id={titleId} className="text-lg font-semibold text-ink">
              {offeringName}
            </h3>
            <p className="text-sm text-ink-muted">
              Código <span className="font-mono">{formatBookingCode(code)}</span>
            </p>
          </div>
          <StatusBadge status={status} labels={CUSTOMER_STATUS_LABELS} />
        </div>
        <DetailList
          items={[
            {
              icon: CalendarDays,
              label: 'Fecha',
              value: `${formatDayTitle(date)}, ${formatTime(time)} h`,
            },
            route !== null && { icon: Route, label: 'Recorrido', value: route },
          ]}
        />
        <p className="font-medium text-ink">{moneyLine(booking, isClosing, today)}</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <ButtonLink to={myBookingPath(code)} variant={isMain ? 'primary' : 'secondary'}>
            {isMain ? next : 'Ver detalle'}
            <span className="sr-only">
              : {offeringName}, {formatDayTitle(date)}
            </span>
          </ButtonLink>
          {hasReceipt(status) && <MyReceipt code={code} variant="secondary" />}
        </div>
      </article>
    </Card>
  )
}

/** What waits for the customer; the others only have details to see. */
const NEXT_STEP: Partial<Record<MyBooking['status'], string>> = {
  PENDING_PAYMENT: 'Pagar',
  QUOTED: 'Ver y responder',
}

function moneyLine(
  { status, price, paymentStatus, paymentDueAt }: MyBooking,
  isClosing: boolean,
  today: string,
): string | null {
  if (price === null) return status === 'REQUESTED' ? 'La empresa todavía no le puso precio.' : null
  const amount = formatMoney(price)
  if (isClosing) return `${amount} · verificando el pago`
  if (status === 'PENDING_PAYMENT' && paymentDueAt !== null) {
    return `${amount} · pagá antes de las ${formatDeadline(paymentDueAt, today)}`
  }
  if (status === 'QUOTED') return `Precio de la empresa: ${amount}`
  switch (paymentStatus) {
    case 'APPROVED':
      return `${amount} · pagado`
    case 'TO_REFUND':
      return `${amount} · devolución pendiente`
    case 'REFUNDED':
      return `${amount} · devuelto`
    case 'DISPUTED':
      return `${amount} · pago en disputa`
    default:
      return amount
  }
}
