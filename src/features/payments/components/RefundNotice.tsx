import type { PaymentStatus } from '../../../shared/booking/types'
import { formatMoney } from '../../../shared/format/money'
import { Alert } from '../../../shared/ui'

export interface RefundNoticeProps {
  readonly status: PaymentStatus | null | undefined
  readonly amount: number | null
}

/** Tells the customer about money that went back or has to. Nothing for any other payment. */
export function RefundNotice({ status, amount }: RefundNoticeProps) {
  const paid = amount === null ? 'el pago' : `el pago de ${formatMoney(amount)}`
  switch (status) {
    case 'TO_REFUND':
      return (
        <Alert tone="warning" title="Devolución pendiente">
          La empresa te tiene que devolver {paid}. Comunicate con ella para coordinarlo.
        </Alert>
      )
    case 'REFUNDED':
      return (
        <Alert tone="info" title="Pago devuelto">
          La empresa devolvió {paid}.
        </Alert>
      )
    case 'DISPUTED':
      return (
        <Alert tone="warning" title="Pago en disputa">
          Hay un reclamo abierto por {paid}. Comunicate con la empresa.
        </Alert>
      )
    default:
      return null
  }
}
