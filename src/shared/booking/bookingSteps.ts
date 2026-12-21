/** Steps of a booking paid online (door to door, exclusive trip). */
export const PAID_BOOKING_STEPS = ['Fecha', 'Tus datos', 'Pago', 'Confirmada'] as const

/** Steps of a request the company quotes (parcel). */
export const QUOTED_BOOKING_STEPS = ['Fecha', 'Tus datos', 'Pedido enviado'] as const

/** Before a day is chosen the customer is on the first step; with the form open, on the second. */
export function formStep(selectedDate: string | null): number {
  return selectedDate ? 1 : 0
}
