import { z } from 'zod'
import { normalizeBookingCode } from '../../shared/format/bookingCode'

function codeField(required: string, invalid: string) {
  return z
    .string()
    .trim()
    .min(1, required)
    .refine((value) => normalizeBookingCode(value) !== null, invalid)
}

export const lookupSchema = z.object({
  code: codeField('Ingresá el código de reserva', 'El código tiene 8 letras y números'),
})

export type LookupFormValues = z.input<typeof lookupSchema>

/** Access codes look like booking codes: same length and letters. */
export const accessCodeSchema = z.object({
  accessCode: codeField(
    'Ingresá el código de acceso',
    'El código de acceso tiene 8 letras y números',
  ),
})

export type AccessCodeFormValues = z.input<typeof accessCodeSchema>
