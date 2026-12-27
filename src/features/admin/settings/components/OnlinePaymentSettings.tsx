import { Link2, Unplug } from 'lucide-react'
import { useState } from 'react'
import { formatShortDate, toIsoDate } from '../../../../shared/format/dates'
import { Alert, Badge, Button, Spinner } from '../../../../shared/ui'
import { useConnectionAnswer, usePaymentAccount } from '../hooks/usePaymentAccount'
import type { PaymentAccount, PaymentMethodSettings } from '../types'
import { ConnectAccountDialog, DisconnectAccountDialog } from './PaymentAccountDialogs'
import { PaymentMethodForm } from './PaymentMethodForm'

/** Mercado Pago: the account where the company collects and, once it works, whether the web offers it. */
export function OnlinePaymentSettings({ settings }: { readonly settings: PaymentMethodSettings }) {
  const account = usePaymentAccount()
  const { isFinishing, error, wasCancelled } = useConnectionAnswer()
  if (account.isPending || isFinishing) {
    return (
      <Spinner label={isFinishing ? 'Conectando tu cuenta…' : 'Cargando la cuenta de cobro…'} />
    )
  }
  if (account.isError) return <Alert tone="error">{account.error.message}</Alert>
  return (
    <div className="flex flex-col gap-4">
      {error && <Alert tone="error">{error.message}</Alert>}
      {wasCancelled && account.data.status === 'DISCONNECTED' && (
        <Alert tone="info">No se conectó ninguna cuenta porque no aceptaste en Mercado Pago.</Alert>
      )}
      {account.data.needed && <AccountSection account={account.data} />}
      {!account.data.allowed && (
        <Alert tone="info">El pago online todavía no está habilitado para tu empresa.</Alert>
      )}
      {settings.available && <PaymentMethodForm settings={settings} />}
    </div>
  )
}

function AccountSection({ account }: { readonly account: PaymentAccount }) {
  const [openDialog, setOpenDialog] = useState<'CONNECT' | 'DISCONNECT' | null>(null)
  const { status, allowed } = account
  const isDisconnected = status === 'DISCONNECTED'
  const canConnect = allowed && (isDisconnected || status === 'RECONNECT')
  const close = () => setOpenDialog(null)
  return (
    <>
      {status === 'RECONNECT' && (
        <Alert tone="warning" title="La cuenta dejó de funcionar">
          Mercado Pago ya no nos deja usarla, así que tus clientes no pueden pagar online. Volvé a
          conectarla con la misma cuenta.
        </Alert>
      )}
      {status === 'CLOSING' && (
        <Alert tone="warning">
          La cuenta se está desconectando. Si sigue así en unos minutos, volvé a desconectarla.
        </Alert>
      )}
      {isDisconnected
        ? allowed && (
            <p className="text-sm text-ink">
              Conectá la cuenta de Mercado Pago de tu empresa. El dinero de cada reserva va directo
              ahí, y las comisiones son las de esa cuenta.
            </p>
          )
        : account.accountId && <AccountDetails account={account} />}
      {(canConnect || !isDisconnected) && (
        <div className="flex flex-wrap gap-2">
          {canConnect && (
            <Button icon={Link2} onClick={() => setOpenDialog('CONNECT')}>
              {isDisconnected ? 'Conectar Mercado Pago' : 'Volver a conectar'}
            </Button>
          )}
          {!isDisconnected && (
            <Button variant="secondary" icon={Unplug} onClick={() => setOpenDialog('DISCONNECT')}>
              Desconectar
            </Button>
          )}
        </div>
      )}
      {openDialog === 'CONNECT' && <ConnectAccountDialog onClose={close} />}
      {openDialog === 'DISCONNECT' && <DisconnectAccountDialog account={account} onClose={close} />}
    </>
  )
}

function AccountDetails({ account }: { readonly account: PaymentAccount }) {
  const { accountId, holder, live, connectedAt, connectedBy } = account
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-line p-3 text-sm text-ink">
      <p className="flex flex-wrap items-center gap-2 font-medium">
        <span className="min-w-0 break-words">{holder ?? 'Cuenta de Mercado Pago'}</span>
        {!live && <Badge tone="warning">Cuenta de prueba</Badge>}
      </p>
      <p>Número de cuenta: {accountId}</p>
      {connectedAt && (
        <p className="text-ink-muted">
          Conectada el {formatShortDate(toIsoDate(new Date(connectedAt)))}
          {connectedBy && ` por ${connectedBy}`}.
        </p>
      )}
    </div>
  )
}
