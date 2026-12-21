import { z } from 'zod'
import type { ContactChannel, NewCustomer } from '../booking/types'
import { requiredText } from './fieldRules'

// Same rules as the backend (CustomerRequest).
const EMAIL = z.email()

export const PHONE_PATTERN = /^[0-9 +()-]{8,30}$/

/** A required phone in any usual format: "2474 55-1234", "+54 9 11 5555 0000". */
export function phoneField(message: string) {
  return z.string().trim().min(1, message).regex(PHONE_PATTERN, 'El teléfono no es válido')
}

export const CONTACT_CHANNEL_LABELS: Record<ContactChannel, string> = {
  WHATSAPP: 'WhatsApp',
  SMS: 'SMS',
}

const CONTACT_CHANNELS = ['WHATSAPP', 'SMS'] as const satisfies readonly ContactChannel[]

export const customerSchema = z.object({
  name: requiredText('El nombre es obligatorio', 120),
  phone: phoneField('El teléfono es obligatorio'),
  email: z
    .string()
    .trim()
    .max(254, 'Admite hasta 254 caracteres')
    .refine((value) => value === '' || EMAIL.safeParse(value).success, 'El email no es válido'),
  notifyBy: z.enum(CONTACT_CHANNELS, 'Elegí cómo recibir el código'),
})

export type CustomerFormValues = z.input<typeof customerSchema>

export const EMPTY_CUSTOMER: CustomerFormValues = {
  name: '',
  phone: '',
  email: '',
  notifyBy: 'WHATSAPP',
}

/** Fields the backend validates inside "customer", for applyFieldErrors. */
export const CUSTOMER_SERVER_FIELDS = [
  'customer.name',
  'customer.phone',
  'customer.email',
  'customer.notifyBy',
] as const

export function toNewCustomer({ name, phone, email, notifyBy }: CustomerFormValues): NewCustomer {
  return { name: name.trim(), phone: phone.trim(), email: email.trim() || undefined, notifyBy }
}
