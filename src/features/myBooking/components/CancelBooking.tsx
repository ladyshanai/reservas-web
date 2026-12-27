import { isCancellable, type BookingStatus } from '../../../shared/booking/bookingStatus'
import { formatMoment, isPastMoment } from '../../../shared/format/dates'
import { Alert, ConfirmButton } from '../../../shared/ui'
import { CompanyContact, useCompany } from '../../company'
import type { useChangeBookingStatus } from '../hooks/useMyBooking'
import type { CustomerBooking } from '../types'

export interface CancelBookingProps {
  readonly found: CustomerBooking
  /** e.g. "Cancelar envío" */
  readonly label: string
  readonly question: string
  readonly changeStatus: ReturnType<typeof useChangeBookingStatus>
}

/** Lets the customer cancel, or tells them who can once the time to do it alone is over. */
export function CancelBooking({
  found: { booking, cancellation },
  label,
  question,
  changeStatus,
}: CancelBookingProps) {
  const { data: company } = useCompany()
  const error = changeStatus.isError && <Alert tone="error">{changeStatus.error.message}</Alert>
  if (!isCancellable(booking.status)) return error

  if (cancellation?.isOver) {
    return (
      <>
        {error}
        <Alert tone="info">
          Se podía cancelar desde acá hasta {formatMoment(cancellation.until)}. Ahora, para
          cancelarla, comunicate con la empresa.
        </Alert>
        {company && <CompanyContact company={company} />}
      </>
    )
  }
  return (
    <>
      {error}
      {cancellation && (
        <p className="text-sm text-ink-muted">{noticeText(booking.status, cancellation.until)}</p>
      )}
      <ConfirmButton
        label={label}
        question={question}
        confirmLabel="Sí, cancelar"
        isLoading={changeStatus.isPending}
        variant="danger-ghost"
        onConfirm={() => changeStatus.mutate('CANCELLED')}
      />
    </>
  )
}

/** Before it is confirmed (unpaid, or its price not accepted) it can always be cancelled. */
function noticeText(status: BookingStatus, until: string): string {
  if (status === 'CONFIRMED') {
    return `Podés cancelarla desde acá hasta ${formatMoment(until)}. Después, solo la empresa puede hacerlo.`
  }
  return isPastMoment(until)
    ? 'Una vez confirmada, solo la empresa puede cancelarla.'
    : `Una vez confirmada, podés cancelarla desde acá hasta ${formatMoment(until)}.`
}
