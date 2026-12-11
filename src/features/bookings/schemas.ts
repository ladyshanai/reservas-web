import { z } from 'zod'
import { optionalFlightCode, requiredText } from '../../shared/forms/fieldRules'

/** Backend limit (CreateDoorToDoorBookingRequest). */
export const MAX_SEATS_PER_BOOKING = 10

export function doorToDoorBookingSchema(freeSeats: number) {
  const maxSeats = Math.min(freeSeats, MAX_SEATS_PER_BOOKING)
  return z.object({
    seats: z
      .number({ error: 'Indicá la cantidad de lugares' })
      .int('Indicá un número entero')
      .min(1, 'Reservá al menos 1 lugar')
      .max(maxSeats, `Podés reservar hasta ${maxSeats} lugares`),
    originAddress: requiredText('La dirección de origen es obligatoria', 200),
    destinationAddress: requiredText('La dirección de destino es obligatoria', 200),
    flightCode: optionalFlightCode,
  })
}

export type DoorToDoorBookingFormValues = z.infer<ReturnType<typeof doorToDoorBookingSchema>>
