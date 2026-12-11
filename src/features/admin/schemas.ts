import { z } from 'zod'
import { isValidAmount } from '../../shared/forms/fieldRules'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

const price = z
  .string()
  .refine(isValidAmount, 'Indicá un precio mayor a cero, con hasta 2 decimales')

export const parcelQuoteSchema = z.object({ price })

export const tripQuoteSchema = z.object({
  price,
  agreedTime: z.string().regex(TIME_PATTERN, 'Indicá el horario (por ejemplo 08:30)'),
})

export type ParcelQuoteValues = z.infer<typeof parcelQuoteSchema>
export type TripQuoteValues = z.infer<typeof tripQuoteSchema>
