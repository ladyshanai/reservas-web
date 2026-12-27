import { z } from 'zod'
import { customerSchema, EMPTY_CUSTOMER } from '../../shared/forms/customer'
import type { PaymentMethod } from '../../shared/booking/paymentMethods'
import { optionalFlightCode, requiredText } from '../../shared/forms/fieldRules'
import { paymentMethodRule } from '../payments'

/**
 * maxSeats: the free seats of the departure, or fewer if the company limits each booking.
 * methods: the ones the customer can choose; none in the panel.
 */
export function doorToDoorBookingSchema(maxSeats: number, methods: readonly PaymentMethod[]) {
  return z.object({
    seats: z
      .number({ error: 'Indicá la cantidad de lugares' })
      .int('Indicá un número entero')
      .min(1, 'Reservá al menos 1 lugar')
      .max(
        maxSeats,
        maxSeats === 1 ? 'Podés reservar 1 lugar' : `Podés reservar hasta ${maxSeats} lugares`,
      ),
    originAddress: requiredText('La dirección de origen es obligatoria', 200),
    destinationAddress: requiredText('La dirección de destino es obligatoria', 200),
    flightCode: optionalFlightCode,
    paymentMethod: paymentMethodRule(methods),
    customer: customerSchema,
  })
}

export type DoorToDoorBookingFormValues = z.input<ReturnType<typeof doorToDoorBookingSchema>>

export const EMPTY_BOOKING: DoorToDoorBookingFormValues = {
  seats: 1,
  originAddress: '',
  destinationAddress: '',
  flightCode: '',
  customer: EMPTY_CUSTOMER,
}
