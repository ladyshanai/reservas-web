import { PAYMENT_METHOD_LABELS, type PaymentMethod } from '../../shared/booking/paymentMethods'
import { formatDeadline } from '../../shared/format/dates'

/** What the company has to know of an unpaid booking: "Eligió efectivo · Tiene hasta las 15:30 para pagar". */
export function unpaidText(
  method: PaymentMethod | null,
  dueAt: string | null,
  today: string,
): string {
  const name = method && PAYMENT_METHOD_LABELS[method]
  return [
    name && `Eligió ${method === 'ONLINE' ? name : name.toLowerCase()}`,
    dueAt && `Tiene hasta las ${formatDeadline(dueAt, today)} para pagar`,
  ]
    .filter(Boolean)
    .join(' · ')
}
