import { Lock } from 'lucide-react'
import { Alert, Button, Modal, Spinner } from '../../../../shared/ui'
import { AffectedBookingsList } from '../../components/AffectedBookingsList'
import { periodLabel } from '../blockedPeriod'
import { useBookingsInTheWay } from '../hooks/useSettings'
import type { NewBlockedPeriod } from '../types'

export interface ConfirmBlockDialogProps {
  /** The block about to be created; null keeps the dialog closed. */
  readonly period: NewBlockedPeriod | null
  /** Service it applies to; null for the whole company. */
  readonly offeringName: string | null
  readonly isLoading: boolean
  readonly onConfirm: () => void
  readonly onClose: () => void
}

/** Says what will be blocked, what happens then and which bookings are in the way, before doing it. */
export function ConfirmBlockDialog({ period, onClose, ...rest }: ConfirmBlockDialogProps) {
  return (
    <Modal isOpen={period !== null} title="¿Bloquear estos días?" onClose={onClose}>
      {period && <BlockSummary period={period} onClose={onClose} {...rest} />}
    </Modal>
  )
}

interface BlockSummaryProps extends ConfirmBlockDialogProps {
  readonly period: NewBlockedPeriod
}

function BlockSummary({ period, offeringName, isLoading, onConfirm, onClose }: BlockSummaryProps) {
  const inTheWay = useBookingsInTheWay(period)
  const isBlocked = inTheWay.data !== undefined && inTheWay.data.length > 0

  return (
    <>
      <div className="flex flex-col gap-1">
        <p className="font-semibold first-letter:uppercase">{periodLabel(period)}</p>
        <p className="text-sm">
          {offeringName === null ? 'Toda la empresa' : `Solo ${offeringName}`} · {period.reason}
        </p>
      </div>
      {inTheWay.isPending && <Spinner label="Buscando reservas en esas fechas…" />}
      {isBlocked ? (
        <Alert
          tone="warning"
          title={
            inTheWay.data.length === 1
              ? 'Hay 1 reserva activa en esas fechas'
              : `Hay ${inTheWay.data.length} reservas activas en esas fechas`
          }
        >
          <p className="mb-3">Para bloquear los días, cancelá primero esas salidas o viajes.</p>
          <AffectedBookingsList bookings={inTheWay.data} />
        </Alert>
      ) : (
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink-muted">
          {inTheWay.data && <li>No hay reservas activas en esas fechas.</li>}
          <li>
            {offeringName === null
              ? 'No se va a poder reservar ningún servicio en esas fechas.'
              : `No se va a poder reservar ${offeringName} en esas fechas. Los demás servicios siguen igual.`}
          </li>
          <li>Sus salidas se quitan. Si después sacás el bloqueo, vuelven a estar disponibles.</li>
          {/* The backend checks again when blocking, so not knowing it here is not a reason to stop. */}
          {inTheWay.isError && (
            <li>
              No pudimos revisar si hay reservas activas. Si las hay, no se bloquea nada y te
              mostramos cuáles son.
            </li>
          )}
        </ul>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Volver
        </Button>
        {!isBlocked && (
          <Button
            icon={Lock}
            isLoading={isLoading}
            disabled={inTheWay.isPending}
            onClick={onConfirm}
          >
            Sí, bloquear
          </Button>
        )}
      </div>
    </>
  )
}
