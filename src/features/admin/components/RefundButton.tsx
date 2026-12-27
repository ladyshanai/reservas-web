import { Undo2 } from 'lucide-react'
import { formatMoney } from '../../../shared/format/money'
import { Alert, ConfirmButton } from '../../../shared/ui'
import { useIsAdmin } from '../../auth'
import { useRefundPayment } from '../hooks/useAdmin'

export interface RefundButtonProps {
  readonly bookingId: number
  readonly customerName: string
  /** The whole price: there are no partial refunds. */
  readonly amount: number
}

/** "Devolver el dinero" of an online payment, asking first: it cannot be undone. Only administrators can. */
export function RefundButton({ bookingId, customerName, amount }: RefundButtonProps) {
  const refund = useRefundPayment(bookingId)
  if (!useIsAdmin()) {
    return (
      <p className="text-sm text-ink-muted">La devolución la hace quien administra la empresa.</p>
    )
  }
  return (
    <div className="flex flex-col gap-2 sm:items-end">
      {refund.isError && <Alert tone="error">{refund.error.message}</Alert>}
      <ConfirmButton
        label="Devolver el dinero"
        question={`¿Devolverle ${formatMoney(amount)} a ${customerName}? Es el total de la reserva, vuelve por Mercado Pago y no se puede deshacer.`}
        confirmLabel="Sí, devolver"
        icon={Undo2}
        className="whitespace-nowrap"
        isLoading={refund.isPending}
        onConfirm={() => refund.mutate(undefined)}
      />
    </div>
  )
}
