import { ReceiptText } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '../../../shared/api'
import { Alert, Button, Modal, Spinner, type ButtonProps } from '../../../shared/ui'
import { useReceipt, type LoadReceiptBooking } from '../hooks/useReceipt'
import { ReceiptPreview } from './ReceiptPreview'

export interface ReceiptViewProps {
  readonly code: string
  readonly load: LoadReceiptBooking
  /** Only in the panel, where the company writes to its customer. */
  readonly customerPhone?: string
}

export interface ReceiptButtonProps
  extends ReceiptViewProps, Pick<ButtonProps, 'variant' | 'size'> {
  readonly onClose?: () => void
}

/** "Ver comprobante": the same for every service, for the customer and the company. */
export function ReceiptButton({ variant, size, onClose, ...content }: ReceiptButtonProps) {
  const [isOpen, setOpen] = useState(false)
  const close = () => {
    setOpen(false)
    onClose?.()
  }
  return (
    <>
      <Button
        variant={variant}
        size={size}
        icon={ReceiptText}
        className="whitespace-nowrap"
        onClick={() => setOpen(true)}
      >
        Ver comprobante
      </Button>
      <Modal isOpen={isOpen} title="Comprobante de reserva" onClose={close}>
        <ReceiptView {...content} />
      </Modal>
    </>
  )
}

/** The receipt and what can be done with it. It is made again each time it appears: in a dialog, when it opens. */
export function ReceiptView({ code, load, customerPhone }: ReceiptViewProps) {
  const { data, error, isFetching, refetch } = useReceipt(code, load)
  if (error && !isFetching) {
    return (
      <>
        <Alert tone="error">
          {error instanceof ApiError
            ? error.message
            : 'No pudimos crear la imagen en este navegador. Probá de nuevo o desde otro.'}
        </Alert>
        <Button variant="secondary" fullWidth onClick={() => void refetch()}>
          Probar de nuevo
        </Button>
      </>
    )
  }
  if (data === null) {
    return (
      <Alert tone="warning">
        Esta reserva ya no tiene comprobante.{' '}
        {customerPhone === undefined
          ? 'Mirá su estado actual en «Mis reservas».'
          : 'Su estado cambió: cerrá esta ventana para verla actualizada.'}
      </Alert>
    )
  }
  return data ? (
    <ReceiptPreview {...data} customerPhone={customerPhone} />
  ) : (
    <Spinner label="Preparando el comprobante…" className="justify-center py-10" />
  )
}
