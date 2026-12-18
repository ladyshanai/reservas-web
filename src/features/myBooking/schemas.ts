import { z } from 'zod'
import { phoneField } from '../../shared/forms/customer'
import { normalizeBookingCode } from '../../shared/format/bookingCode'

export const lookupSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Ingresá el código de reserva')
    .refine((value) => normalizeBookingCode(value) !== null, 'El código tiene 8 letras y números'),
  phone: phoneField('Ingresá el teléfono que dejaste al reservar'),
})

export type LookupFormValues = z.input<typeof lookupSchema>
