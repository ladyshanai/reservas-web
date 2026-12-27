/** How a fixed-price booking can be paid, in the order the backend offers them. */
export type PaymentMethod = 'ONLINE' | 'TRANSFER' | 'CASH'

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  ONLINE: 'Mercado Pago',
  TRANSFER: 'Transferencia',
  CASH: 'Efectivo',
}

/** What a customer has to know to pay the company directly. */
export interface PaymentDetails {
  readonly instructions: string | null
  /** Owner of the account, for transfers. */
  readonly holder: string | null
  readonly alias: string | null
  /** CBU or CVU. */
  readonly account: string | null
}

/** How a booking still unpaid can be paid; null for the ones that are not possible. */
export interface PaymentOptions {
  readonly online: boolean
  readonly transfer: PaymentDetails | null
  readonly cash: PaymentDetails | null
}

/** The company collects it, so it is the one that confirms the booking. */
export function isPaidDirectly(options: PaymentOptions | null | undefined): boolean {
  return Boolean(options?.transfer ?? options?.cash)
}
