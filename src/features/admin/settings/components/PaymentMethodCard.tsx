import type { PaymentMethod } from '../../../../shared/booking/paymentMethods'
import { formatShortDate, toIsoDate } from '../../../../shared/format/dates'
import { Badge, Card, CardHeader } from '../../../../shared/ui'
import type { PaymentMethodSettings } from '../types'
import { OnlinePaymentSettings } from './OnlinePaymentSettings'
import { PaymentMethodForm } from './PaymentMethodForm'

const TEXTS: Record<PaymentMethod, { title: string; description: string }> = {
  ONLINE: {
    title: 'Mercado Pago',
    description: 'El cliente paga en el momento y la reserva se confirma sola.',
  },
  TRANSFER: {
    title: 'Transferencia',
    description: 'El cliente ve estos datos al reservar. Vos confirmás cuando registrás el cobro.',
  },
  CASH: {
    title: 'Efectivo',
    description: 'El cliente te paga antes de viajar. Vos confirmás cuando registrás el cobro.',
  },
}

/** One way to pay: whether customers can choose it and what they need to know. */
export function PaymentMethodCard({ settings }: { readonly settings: PaymentMethodSettings }) {
  const { method, enabled, available, updatedAt, updatedBy } = settings
  const texts = TEXTS[method]
  const isOffered = enabled && available
  return (
    <Card role="region" aria-labelledby={`payment-${method}`}>
      <CardHeader
        titleId={`payment-${method}`}
        title={texts.title}
        description={texts.description}
        actions={
          <Badge tone={isOffered ? 'success' : 'neutral'}>
            {isOffered ? 'Activo' : 'Inactivo'}
          </Badge>
        }
      />
      {method === 'ONLINE' ? (
        <OnlinePaymentSettings settings={settings} />
      ) : (
        <PaymentMethodForm settings={settings} />
      )}
      {updatedAt && (
        <p className="mt-3 text-sm text-ink-muted">
          Último cambio: {formatShortDate(toIsoDate(new Date(updatedAt)))}
          {updatedBy && `, por ${updatedBy}`}.
        </p>
      )}
    </Card>
  )
}
