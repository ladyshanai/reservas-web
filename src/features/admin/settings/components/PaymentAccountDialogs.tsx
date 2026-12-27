import { Alert, Modal } from '../../../../shared/ui'
import { useDisconnectAccount, useStartConnection } from '../hooks/usePaymentAccount'
import type { PaymentAccount } from '../types'
import { PasswordForm } from './PasswordForm'

export function ConnectAccountDialog({ onClose }: { readonly onClose: () => void }) {
  const connect = useStartConnection()
  return (
    <Modal
      isOpen
      title="Conectar Mercado Pago"
      description="Te llevamos a Mercado Pago. Ingresá con la cuenta de la empresa, no con una personal, y aceptá: ahí va a llegar el dinero de tus clientes."
      onClose={onClose}
    >
      <PasswordForm
        submitLabel="Ir a Mercado Pago"
        mutation={connect}
        onSubmit={(currentPassword, onError) => connect.mutate(currentPassword, { onError })}
      />
    </Modal>
  )
}

export interface DisconnectAccountDialogProps {
  readonly account: PaymentAccount
  readonly onClose: () => void
}

export function DisconnectAccountDialog({ account, onClose }: DisconnectAccountDialogProps) {
  const disconnect = useDisconnectAccount()
  const { paidBookings } = account
  return (
    <Modal
      isOpen
      title="Desconectar Mercado Pago"
      description="Tus clientes no van a poder pagar online, y se cierran los pagos que tengan abiertos sin terminar."
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        {paidBookings > 0 && (
          <Alert tone="warning">
            {paidBookings === 1
              ? 'Hay 1 reserva por viajar pagada en esta cuenta.'
              : `Hay ${paidBookings} reservas por viajar pagadas en esta cuenta.`}{' '}
            Mientras esté desconectada, no vas a poder devolver ese dinero desde el panel.
          </Alert>
        )}
        <p className="text-sm text-ink">
          Después, quitá también el permiso desde tu cuenta de Mercado Pago, en las aplicaciones
          conectadas.
        </p>
        <PasswordForm
          submitLabel="Desconectar"
          variant="danger"
          mutation={disconnect}
          onSubmit={(currentPassword, onError) =>
            disconnect.mutate(currentPassword, { onSuccess: onClose, onError })
          }
        />
      </div>
    </Modal>
  )
}
