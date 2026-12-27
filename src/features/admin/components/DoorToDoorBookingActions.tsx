import { Alert, ConfirmButton } from '../../../shared/ui'
import { useIsAdmin } from '../../auth'
import { useCancelDoorToDoorBooking } from '../hooks/useAdmin'
import type { DoorToDoorBooking } from '../types'
import { refundNote } from '../refundNote'
import { RecordPaymentButton } from './RecordPaymentButton'
import { RefundButton } from './RefundButton'

const CANCEL_QUESTION =
  '¿Cancelar esta reserva? No se puede deshacer. Sus lugares quedan libres. Avisale al cliente: no le llega ningún mensaje.'

export interface DoorToDoorBookingActionsProps {
  readonly booking: DoorToDoorBooking
  /** The departure already left: it is too late to cancel. */
  readonly hasLeft: boolean
}

/** What the company can do with a booking: collect it while unpaid, cancel it before it leaves, or refund it. */
export function DoorToDoorBookingActions({ booking, hasLeft }: DoorToDoorBookingActionsProps) {
  const cancel = useCancelDoorToDoorBooking(booking.bookingId)
  const isAdmin = useIsAdmin()
  const isUnpaid = booking.status === 'PENDING_PAYMENT'
  const canCancel = !hasLeft && (isUnpaid || booking.status === 'CONFIRMED')
  const amount = isUnpaid ? booking.appliedPrice : null
  if (booking.payment?.refundable && booking.appliedPrice !== null) {
    return (
      <RefundButton
        bookingId={booking.bookingId}
        customerName={booking.customer.name}
        amount={booking.appliedPrice}
      />
    )
  }
  if (!canCancel && amount === null) return null

  return (
    <div className="mt-1 flex flex-col gap-2">
      {cancel.isError && <Alert tone="error">{cancel.error.message}</Alert>}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        {amount !== null && (
          <RecordPaymentButton
            bookingId={booking.bookingId}
            customerName={booking.customer.name}
            amount={amount}
            chosenMethod={booking.paymentMethod}
          />
        )}
        {canCancel && (
          <ConfirmButton
            label="Cancelar reserva"
            question={
              isUnpaid
                ? CANCEL_QUESTION
                : `${CANCEL_QUESTION} ${refundNote(booking.payment, isAdmin)}`
            }
            confirmLabel="Sí, cancelar"
            variant="danger-ghost"
            className="whitespace-nowrap sm:ml-auto"
            isLoading={cancel.isPending}
            onConfirm={() => cancel.mutate(undefined)}
          />
        )}
      </div>
    </div>
  )
}
