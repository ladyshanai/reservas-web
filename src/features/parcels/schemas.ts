import { z } from 'zod'
import { isValidAmount, requiredText } from '../../shared/forms/fieldRules'

// Same rules as the backend (CreateParcelRequest).
const PHONE_PATTERN = /^[0-9 +()-]{8,30}$/

const phone = (message: string) =>
  z.string().trim().min(1, message).regex(PHONE_PATTERN, 'El teléfono no es válido')

export const parcelSchema = z
  .object({
    type: z.enum(['SHIPMENT', 'PICKUP'], { error: 'Indicá si es envío o retiro' }),
    size: z.enum(['SMALL', 'MEDIUM', 'LARGE'], { error: 'Elegí el tamaño' }),
    description: requiredText('La descripción es obligatoria', 500),
    originAddress: requiredText('La dirección de origen es obligatoria', 200),
    destinationAddress: requiredText('La dirección de destino es obligatoria', 200),
    cashEnvelope: z.boolean(),
    declaredAmount: z.string().trim(),
    senderName: requiredText('El nombre de quien entrega es obligatorio', 100),
    senderPhone: phone('El teléfono de quien entrega es obligatorio'),
    recipientName: requiredText('El nombre de quien recibe es obligatorio', 100),
    recipientPhone: phone('El teléfono de quien recibe es obligatorio'),
  })
  .superRefine((values, context) => {
    if (!values.cashEnvelope) {
      return
    }
    if (!isValidAmount(values.declaredAmount)) {
      context.addIssue({
        code: 'custom',
        path: ['declaredAmount'],
        message: 'Indicá el monto del sobre (mayor a cero, hasta 2 decimales)',
      })
    }
  })

export type ParcelFormValues = z.input<typeof parcelSchema>
