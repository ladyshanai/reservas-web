import { MonitorSmartphone, Search } from 'lucide-react'
import { useState } from 'react'
import { AccessCodeResult } from '../../../shared/booking/AccessCodeResult'
import { formatBookingCode } from '../../../shared/format/bookingCode'
import { Alert, Button, ConfirmButton, Modal } from '../../../shared/ui'
import { useCreateAccessCode, useForgetBooking } from '../hooks/useMyBooking'

export interface DeviceAccessProps {
  readonly code: string
  readonly onForgotten: () => void
  readonly onAnother: () => void
}

/** Where the booking can be opened: here, on another device, or no longer here. */
export function DeviceAccess({ code, onForgotten, onAnother }: DeviceAccessProps) {
  const forget = useForgetBooking(code)
  const [isSharing, setSharing] = useState(false)
  return (
    <div className="flex flex-col gap-3">
      {forget.isError && <Alert tone="error">{forget.error.message}</Alert>}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start">
        <Button variant="secondary" icon={MonitorSmartphone} onClick={() => setSharing(true)}>
          Usar en otro dispositivo
        </Button>
        <Button variant="secondary" icon={Search} onClick={onAnother}>
          Ver otra reserva
        </Button>
        <ConfirmButton
          label="Olvidar en este dispositivo"
          question="¿Olvidar esta reserva en este dispositivo? No se cancela. Para volver a abrirla acá vas a necesitar un código de acceso."
          confirmLabel="Sí, olvidar"
          variant="ghost"
          isLoading={forget.isPending}
          onConfirm={() => forget.mutate(undefined, { onSuccess: onForgotten })}
        />
      </div>
      <Modal isOpen={isSharing} title="Usar en otro dispositivo" onClose={() => setSharing(false)}>
        <ShareAccess code={code} />
      </Modal>
    </div>
  )
}

/** Lives only while the dialog is open, so the code is forgotten when it closes. */
function ShareAccess({ code }: { readonly code: string }) {
  const accessCode = useCreateAccessCode(code)
  if (accessCode.isSuccess) {
    return (
      <AccessCodeResult code={accessCode.data}>
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-ink">
          <li>En el otro dispositivo, entrá a «Mi reserva».</li>
          <li>
            Buscá la reserva <span className="font-mono">{formatBookingCode(code)}</span>.
          </li>
          <li>Ingresá este código de acceso.</li>
        </ol>
      </AccessCodeResult>
    )
  }
  return (
    <>
      <p className="text-sm text-ink">
        Te damos un código para abrir esta reserva en otro teléfono o computadora. Quien lo use va a
        poder ver tus datos, pagarla y cancelarla: no se lo pases a nadie que no viaje con vos.
      </p>
      {accessCode.isError && <Alert tone="error">{accessCode.error.message}</Alert>}
      <Button
        fullWidth
        isLoading={accessCode.isPending}
        onClick={() => accessCode.mutate(undefined)}
      >
        Generar código de acceso
      </Button>
    </>
  )
}
