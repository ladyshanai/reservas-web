import { apiRequest } from '../../../../shared/api'
import type { PaymentMethod } from '../../../../shared/booking/paymentMethods'
import type { PaymentMethodSettings, PaymentMethodValues } from '../types'

const METHODS = '/admin/company/payment-methods'

/** Every method, offered or not. */
export function getPaymentMethods(signal?: AbortSignal): Promise<PaymentMethodSettings[]> {
  return apiRequest<PaymentMethodSettings[]>(METHODS, { signal })
}

/** Replaces the whole method. */
export function updatePaymentMethod(
  method: PaymentMethod,
  values: PaymentMethodValues,
): Promise<PaymentMethodSettings> {
  return apiRequest<PaymentMethodSettings>(`${METHODS}/${method}`, { method: 'PUT', body: values })
}
