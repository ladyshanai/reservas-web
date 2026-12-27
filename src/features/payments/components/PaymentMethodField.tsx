import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../../../shared/booking/paymentMethods'
import { RadioGroupField, type RadioGroupFieldProps } from '../../../shared/ui'

export interface PaymentMethodFieldProps extends Omit<RadioGroupFieldProps, 'legend' | 'options'> {
  readonly methods: readonly PaymentMethod[]
}

/** "¿Cómo vas a pagar?" of a booking form; nothing when there is only one way. */
export function PaymentMethodField({ methods, ...field }: PaymentMethodFieldProps) {
  if (methods.length < 2) return null
  return (
    <RadioGroupField
      legend="¿Cómo vas a pagar?"
      options={methods.map((method) => ({ value: method, label: PAYMENT_METHOD_LABELS[method] }))}
      {...field}
    />
  )
}
