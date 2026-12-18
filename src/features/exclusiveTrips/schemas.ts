import { z } from 'zod'
import { customerSchema } from '../../shared/forms/customer'
import { optionalFlightCode, requiredText } from '../../shared/forms/fieldRules'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

/** The passenger limit comes from the chosen day (data configured by the company). */
export function exclusiveTripSchema(maxPassengers: number) {
  return z.object({
    direction: z.enum(['OUTBOUND', 'RETURN'], { error: 'Indicá si es ida o búsqueda' }),
    requestedTime: z.string().regex(TIME_PATTERN, 'Indicá el horario (por ejemplo 08:30)'),
    passengers: z
      .number({ error: 'Indicá la cantidad de pasajeros' })
      .int('Indicá un número entero')
      .min(1, 'Debe viajar al menos 1 pasajero')
      .max(maxPassengers, `Pueden viajar hasta ${maxPassengers} pasajeros`),
    originAddress: requiredText('La dirección de origen es obligatoria', 200),
    destinationAddress: requiredText('La dirección de destino es obligatoria', 200),
    flightCode: optionalFlightCode,
    customer: customerSchema,
  })
}

export type ExclusiveTripFormValues = z.input<ReturnType<typeof exclusiveTripSchema>>
