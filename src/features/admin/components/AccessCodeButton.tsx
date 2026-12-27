import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { AccessCodeResult } from '../../../shared/booking/AccessCodeResult'
import { formatBookingCode } from '../../../shared/format/bookingCode'
import { Alert, Button, CheckboxField, Modal } from '../../../shared/ui'
import { useIssueAccessCode } from '../hooks/useAdmin'

export interface AccessCodeButtonProps {
  readonly bookingId: number
  readonly bookingCode: string
  readonly customerName: string
  /** Nobody has opened the booking yet, so there is nothing to close. */
  readonly isNew?: boolean
}

/** "Dar acceso": a code to dictate to a customer who booked by phone, or lost the device they booked with. */
export function AccessCodeButton(props: AccessCodeButtonProps) {
  const [isOpen, setOpen] = useState(false)
  return (
    <>
      <Button
        variant={props.isNew ? 'secondary' : 'ghost'}
        size="sm"
        icon={KeyRound}
        className="whitespace-nowrap"
        onClick={() => setOpen(true)}
      >
        Dar acceso
      </Button>
      <Modal
        isOpen={isOpen}
        title="Dar acceso a la reserva"
        description={`Reserva de ${props.customerName}.`}
        onClose={() => setOpen(false)}
      >
        <IssueAccessCode {...props} />
      </Modal>
    </>
  )
}

/** Lives only while the dialog is open, so the code is forgotten when it closes. */
function IssueAccessCode({ bookingId, bookingCode, isNew = false }: AccessCodeButtonProps) {
  const issue = useIssueAccessCode(bookingId)
  const [revokePrevious, setRevokePrevious] = useState(false)

  if (issue.isSuccess) {
    return (
      <AccessCodeResult code={issue.data}>
        <p className="text-sm text-ink">
          Dictáselo por teléfono. El cliente entra a «Mis reservas», busca el código de reserva{' '}
          <span className="font-mono">{formatBookingCode(bookingCode)}</span> e ingresa este código
          de acceso. Al cerrar esta ventana no lo vas a poder ver de nuevo, pero podés generar otro.
        </p>
      </AccessCodeResult>
    )
  }
  return (
    <>
      <p className="text-sm text-ink">
        Genera un código para que el cliente vea, pague o cancele esta reserva desde su teléfono.
      </p>
      <Alert tone="warning">
        Dáselo solo si estás seguro de que es el cliente. Llamalo vos al teléfono de la reserva o
        pedile datos del viaje.
      </Alert>
      {!isNew && (
        <CheckboxField
          label="Perdió el teléfono o entró otra persona"
          hint="Cierra ahora mismo los accesos anteriores a esta reserva."
          checked={revokePrevious}
          onChange={(event) => setRevokePrevious(event.target.checked)}
        />
      )}
      {issue.isError && <Alert tone="error">{issue.error.message}</Alert>}
      <Button fullWidth isLoading={issue.isPending} onClick={() => issue.mutate(revokePrevious)}>
        Generar código de acceso
      </Button>
    </>
  )
}
