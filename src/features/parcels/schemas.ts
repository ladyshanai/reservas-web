import { zodResolver } from '@hookform/resolvers/zod'
import type { Resolver } from 'react-hook-form'
import { z } from 'zod'
import type { ContactChannel } from '../../shared/booking/types'
import {
  customerSchema,
  EMPTY_CUSTOMER,
  phoneField as phone,
  toNewCustomer,
} from '../../shared/forms/customer'
import { isValidAmount, parseAmount, requiredText } from '../../shared/forms/fieldRules'
import type { NewParcel } from './types'

/** Who asks for the parcel: whoever hands it over, whoever gets it, or someone else. */
export const REQUESTERS = ['SENDER', 'RECIPIENT', 'OTHER'] as const
export type Requester = (typeof REQUESTERS)[number]

const MAX_PERSON_NAME = 100

/** What the customer chose decides what else is asked. A hidden field keeps its text but no longer counts. */
export function parcelSchema({
  requester,
  cashEnvelope,
}: {
  readonly requester: Requester
  readonly cashEnvelope: boolean
}) {
  const unused = z.string()
  return z.object({
    type: z.enum(['SHIPMENT', 'PICKUP'], { error: 'Indicá si es envío o retiro' }),
    size: z.enum(['SMALL', 'MEDIUM', 'LARGE'], { error: 'Elegí el tamaño' }),
    description: requiredText('La descripción es obligatoria', 500),
    cashEnvelope: z.boolean(),
    declaredAmount: cashEnvelope
      ? z
          .string()
          .refine(isValidAmount, 'Indicá el monto del sobre (mayor a cero, hasta 2 decimales)')
      : unused,
    requester: z.enum(REQUESTERS),
    senderName:
      requester === 'SENDER'
        ? unused
        : requiredText('El nombre de quien entrega es obligatorio', MAX_PERSON_NAME),
    senderPhone:
      requester === 'SENDER' ? unused : phone('El teléfono de quien entrega es obligatorio'),
    originAddress: requiredText('La dirección de origen es obligatoria', 200),
    recipientName:
      requester === 'RECIPIENT'
        ? unused
        : requiredText('El nombre de quien recibe es obligatorio', MAX_PERSON_NAME),
    recipientPhone:
      requester === 'RECIPIENT' ? unused : phone('El teléfono de quien recibe es obligatorio'),
    destinationAddress: requiredText('La dirección de destino es obligatoria', 200),
    customer:
      requester === 'OTHER'
        ? customerSchema
        : // The same name is also the one of the sender or the recipient, which admits less.
          customerSchema.extend({
            name: requiredText('El nombre es obligatorio', MAX_PERSON_NAME),
          }),
  })
}

type ParcelSchema = ReturnType<typeof parcelSchema>
export type ParcelFormValues = z.input<ParcelSchema>
export type ParcelValues = z.output<ParcelSchema>

export const parcelResolver: Resolver<ParcelFormValues, unknown, ParcelValues> = (
  values,
  context,
  options,
) => zodResolver(parcelSchema(values))(values, context, options)

export const EMPTY_PARCEL: Omit<ParcelFormValues, 'size'> = {
  type: 'SHIPMENT',
  description: '',
  cashEnvelope: false,
  declaredAmount: '',
  requester: 'SENDER',
  senderName: '',
  senderPhone: '',
  originAddress: '',
  recipientName: '',
  recipientPhone: '',
  destinationAddress: '',
  customer: EMPTY_CUSTOMER,
}

/** The customer writes their own data once: here it also becomes the sender's or the recipient's. */
export function toNewParcel(
  { requester, declaredAmount, customer, ...values }: ParcelValues,
  slotId: number,
  channels: readonly ContactChannel[],
): NewParcel {
  const own = toNewCustomer(customer, channels)
  return {
    ...values,
    ...(requester === 'SENDER' && { senderName: own.name, senderPhone: own.phone }),
    ...(requester === 'RECIPIENT' && { recipientName: own.name, recipientPhone: own.phone }),
    slotId,
    // The backend rejects an amount on a parcel that is not a cash envelope.
    declaredAmount: values.cashEnvelope ? parseAmount(declaredAmount) : undefined,
    customer: own,
  }
}
