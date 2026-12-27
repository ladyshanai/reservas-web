import { z } from 'zod'
import type { PaymentMethod } from '../../shared/booking/paymentMethods'
import { customerSchema } from '../../shared/forms/customer'
import { optionalFlightCode, requiredText } from '../../shared/forms/fieldRules'
import { paymentMethodRule } from '../payments'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

/** The passenger limit, the routes and the ways to pay are data of the company; without routes there is none to choose. */
export function exclusiveTripSchema(
  maxPassengers: number,
  hasRoutes: boolean,
  methods: readonly PaymentMethod[],
) {
  return z.object({
    /** Id of the route; a radio group without a choice is null. */
    routeId: hasRoutes
      ? z.string({ error: 'Elegí el recorrido' }).min(1, 'Elegí el recorrido')
      : z.string().nullish(),
    requestedTime: z.string().regex(TIME_PATTERN, 'Indicá el horario (por ejemplo 08:30)'),
    passengers: z
      .number({ error: 'Indicá la cantidad de pasajeros' })
      .int('Indicá un número entero')
      .min(1, 'Debe viajar al menos 1 pasajero')
      .max(maxPassengers, `Pueden viajar hasta ${maxPassengers} pasajeros`),
    originAddress: requiredText('La dirección de origen es obligatoria', 200),
    destinationAddress: requiredText('La dirección de destino es obligatoria', 200),
    flightCode: optionalFlightCode,
    paymentMethod: paymentMethodRule(methods),
    customer: customerSchema,
  })
}

export type ExclusiveTripFormValues = z.input<ReturnType<typeof exclusiveTripSchema>>
