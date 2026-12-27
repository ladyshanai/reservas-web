import { z } from 'zod'
import type { PaymentMethod } from '../../shared/booking/paymentMethods'

const NOT_CHOSEN = 'Elegí cómo vas a pagar'

/** With a single method there is nothing to choose. A radio group without a choice is null. */
export function paymentMethodRule(methods: readonly PaymentMethod[]) {
  return z
    .enum(['ONLINE', 'TRANSFER', 'CASH'])
    .nullish()
    .refine((chosen) => methods.length < 2 || (chosen && methods.includes(chosen)), NOT_CHOSEN)
}

/** The method the booking will have; undefined while the customer has to choose, or if it is not known. */
export function methodToUse(
  methods: readonly PaymentMethod[],
  chosen: PaymentMethod | null | undefined,
): PaymentMethod | undefined {
  if (methods.length < 2) return methods[0]
  return chosen && methods.includes(chosen) ? chosen : undefined
}

/** Text of the button that books: only the online payment comes right after it. */
export function bookLabel(
  methods: readonly PaymentMethod[],
  chosen: PaymentMethod | null | undefined,
): string {
  return methods.length === 0 || methodToUse(methods, chosen) === 'ONLINE'
    ? 'Reservar y pagar'
    : 'Reservar'
}
