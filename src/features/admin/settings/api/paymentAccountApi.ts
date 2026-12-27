import { apiRequest } from '../../../../shared/api'
import type { PaymentAccount, PaymentAccountAnswer } from '../types'

const ACCOUNT = '/admin/company/payment-account'

export function getPaymentAccount(signal?: AbortSignal): Promise<PaymentAccount> {
  return apiRequest<PaymentAccount>(ACCOUNT, { signal })
}

/** Answers the page of Mercado Pago where the owner of the account accepts. */
export function startConnection(currentPassword: string): Promise<{ readonly url: string }> {
  return apiRequest<{ readonly url: string }>(`${ACCOUNT}/authorizations`, {
    method: 'POST',
    body: { currentPassword },
  })
}

export function finishConnection(answer: PaymentAccountAnswer): Promise<PaymentAccount> {
  return apiRequest<PaymentAccount>(ACCOUNT, { method: 'PUT', body: answer })
}

export function disconnectAccount(currentPassword: string): Promise<PaymentAccount> {
  return apiRequest<PaymentAccount>(`${ACCOUNT}/disconnections`, {
    method: 'POST',
    body: { currentPassword },
  })
}
