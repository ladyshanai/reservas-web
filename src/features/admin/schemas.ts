import { z } from 'zod'
import { isValidAmount } from '../../shared/forms/fieldRules'

const price = z
  .string()
  .refine(isValidAmount, 'Indicá un precio mayor a cero, con hasta 2 decimales')

export const parcelQuoteSchema = z.object({ price })

export type ParcelQuoteValues = z.infer<typeof parcelQuoteSchema>
