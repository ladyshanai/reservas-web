import type { ReactNode } from 'react'
import { Alert, Button, Modal, Spinner } from '../../../../shared/ui'
import { AffectedBookingsList } from '../../components/AffectedBookingsList'
import { useScheduleBookings } from '../hooks/useSettings'

export interface ConfirmScheduleDialogProps {
  readonly isOpen: boolean
  readonly title: string
  readonly scheduleId: number
  /** What the change does to the departures. */
  readonly children: ReactNode
  /** What happens to the bookings there already are. */
  readonly bookingsNote: string
  readonly confirmLabel: string
  readonly confirmVariant?: 'primary' | 'danger'
  readonly isLoading: boolean
  readonly onConfirm: () => void
  readonly onClose: () => void
}

/** Shows the customers a schedule change touches, before making it. */
export function ConfirmScheduleDialog({
  isOpen,
  title,
  onClose,
  ...rest
}: ConfirmScheduleDialogProps) {
  return (
    <Modal isOpen={isOpen} title={title} onClose={onClose}>
      <ScheduleBookings onClose={onClose} {...rest} />
    </Modal>
  )
}

/** Only mounted while the dialog is open, so the bookings are asked for each time. */
function ScheduleBookings({
  scheduleId,
  children,
  bookingsNote,
  confirmLabel,
  confirmVariant = 'primary',
  isLoading,
  onConfirm,
  onClose,
}: Omit<ConfirmScheduleDialogProps, 'isOpen' | 'title'>) {
  const bookings = useScheduleBookings(scheduleId)

  return (
    <>
      <div className="flex flex-col gap-1 text-sm">{children}</div>
      {bookings.isPending && <Spinner label="Buscando reservas en este horario…" />}
      {bookings.data?.length === 0 && (
        <p className="text-sm text-ink-muted">No hay reservas en sus próximas salidas.</p>
      )}
      {bookings.data && bookings.data.length > 0 && (
        <Alert
          tone="warning"
          title={
            bookings.data.length === 1
              ? 'Hay 1 reserva en sus próximas salidas'
              : `Hay ${bookings.data.length} reservas en sus próximas salidas`
          }
        >
          <p className="mb-3">{bookingsNote}</p>
          <AffectedBookingsList bookings={bookings.data} />
        </Alert>
      )}
      {/* Not knowing is not a reason to stop: the answer to the change brings the customers too. */}
      {bookings.isError && (
        <Alert tone="warning">
          No pudimos revisar si hay reservas. Si seguís y las hay, te mostramos después a quién
          avisarle.
        </Alert>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Volver
        </Button>
        <Button
          variant={confirmVariant}
          isLoading={isLoading}
          disabled={bookings.isPending}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </>
  )
}
