import { z } from 'zod'

/** Mercado Pago sends the receipt there, so it is asked only if the booking has no email. */
export const payerSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Ingresá un email para recibir el comprobante')
    .max(254, 'Admite hasta 254 caracteres')
    .pipe(z.email('El email no es válido')),
})

export type PayerFormValues = z.input<typeof payerSchema>
