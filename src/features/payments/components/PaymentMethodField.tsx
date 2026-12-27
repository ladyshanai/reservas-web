import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../../../shared/booking/paymentMethods'
import { OptionCardGroup, type OptionCardGroupProps } from '../../../shared/ui'

const DESCRIPTIONS: Record<PaymentMethod, string> = {
  ONLINE: 'Pagás ahora, con tarjeta o dinero en cuenta.',
  TRANSFER: 'La empresa confirma la reserva cuando recibe el dinero.',
  CASH: 'La empresa confirma la reserva cuando le pagás.',
}

export interface PaymentMethodFieldProps extends Omit<OptionCardGroupProps, 'legend' | 'options'> {
  readonly methods: readonly PaymentMethod[]
}

/** "¿Cómo vas a pagar?" of a booking form; nothing when there is only one way. */
export function PaymentMethodField({ methods, ...field }: PaymentMethodFieldProps) {
  if (methods.length < 2) return null
  return (
    <OptionCardGroup
      legend="¿Cómo vas a pagar?"
      options={methods.map((method) => ({
        value: method,
        label: PAYMENT_METHOD_LABELS[method],
        description: DESCRIPTIONS[method],
      }))}
      {...field}
    />
  )
}
