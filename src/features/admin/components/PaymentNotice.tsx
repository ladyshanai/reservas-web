import { Badge, type BadgeTone } from '../../../shared/ui'
import type { BookingPayment } from '../types'

interface Notice {
  readonly tone: BadgeTone
  readonly label: string
  readonly detail?: string
}

/** Undefined when the status of the booking already says it all. */
function noticeOf({ status, refundable }: BookingPayment): Notice | undefined {
  switch (status) {
    case 'TO_REFUND':
      return {
        tone: 'warning',
        label: 'Para devolver',
        detail: 'El pago llegó cuando la reserva ya no estaba vigente.',
      }
    case 'REFUNDED':
      return { tone: 'neutral', label: 'Dinero devuelto' }
    case 'DISPUTED':
      return {
        tone: 'danger',
        label: 'Pago desconocido',
        detail:
          'El cliente desconoció el pago ante su tarjeta. Respondé el reclamo en Mercado Pago.',
      }
    case 'APPROVED':
      return refundable
        ? { tone: 'neutral', label: 'Pagada', detail: 'El dinero todavía no se devolvió.' }
        : undefined
    default:
      return undefined
  }
}

/** What happened to the money of a booking, when it needs attention or was given back. */
export function PaymentNotice({ payment }: { readonly payment: BookingPayment | null }) {
  const notice = payment && noticeOf(payment)
  if (!notice) return null
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <Badge tone={notice.tone}>{notice.label}</Badge>
      {notice.detail && <p className="text-sm text-ink-muted">{notice.detail}</p>}
    </div>
  )
}
