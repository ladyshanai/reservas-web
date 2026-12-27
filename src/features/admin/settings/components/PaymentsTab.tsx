import { Alert, Spinner } from '../../../../shared/ui'
import { usePaymentMethodSettings } from '../hooks/usePaymentMethods'
import { PaymentMethodCard } from './PaymentMethodCard'

/** "Pagos": how customers can pay a booking with a fixed price. */
export function PaymentsTab() {
  const methods = usePaymentMethodSettings()
  if (methods.isPending) return <Spinner label="Cargando medios de pago…" />
  if (methods.isError) return <Alert tone="error">{methods.error.message}</Alert>
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <Alert tone="info">
        Tus clientes eligen uno de los medios activos al reservar. Tiene que quedar al menos uno.
        Las reservas ya hechas siguen con el que eligieron.
      </Alert>
      {methods.data.map((settings) => (
        <PaymentMethodCard key={settings.method} settings={settings} />
      ))}
    </div>
  )
}
