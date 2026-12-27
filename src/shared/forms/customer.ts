import { z } from 'zod'
import type { ContactChannel, NewCustomer } from '../booking/types'
import { toNationalPhone } from '../format/phone'
import { requiredText } from './fieldRules'

// Same rules as the backend (CustomerRequest).
const EMAIL = z.email()

export const PHONE_PATTERN = /^[0-9 +()-]{8,30}$/

/** A required phone in any usual format: "2474 55-1234", "+54 9 11 5555 0000". */
export function phoneField(message: string) {
  return z.string().trim().min(1, message).regex(PHONE_PATTERN, 'El teléfono no es válido')
}

/** Same message as the backend (ArgentinePhoneFormat). */
export const INVALID_CUSTOMER_PHONE =
  'Ingresá un celular de Argentina con código de área, sin 0 ni 15. Por ejemplo: 2475 408616.'

/** The customer's mobile: Argentine, with area code. +54, 9, 0 and 15 are tolerated and dropped by the backend. */
export function customerPhoneField(message: string) {
  return z
    .string()
    .trim()
    .min(1, message)
    .refine((value) => toNationalPhone(value) !== null, INVALID_CUSTOMER_PHONE)
}

/** Empty, or an email. */
export const optionalEmail = z
  .string()
  .trim()
  .max(254, 'Admite hasta 254 caracteres')
  .refine((value) => value === '' || EMAIL.safeParse(value).success, 'El email no es válido')

/** Who fills in a booking form: the customer on the web, or the company for a customer. */
export type BookedBy = 'CUSTOMER' | 'COMPANY'

export const CONTACT_CHANNEL_LABELS: Record<ContactChannel, string> = {
  WHATSAPP: 'WhatsApp',
  SMS: 'SMS',
}

const CONTACT_CHANNELS = ['WHATSAPP', 'SMS'] as const satisfies readonly ContactChannel[]

export const customerSchema = z.object({
  name: requiredText('El nombre es obligatorio', 120),
  phone: customerPhoneField('El teléfono es obligatorio'),
  email: optionalEmail,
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

/** @param channels the ones the company sends its messages by */
export function toNewCustomer(
  { name, phone, email, notifyBy }: CustomerFormValues,
  channels: readonly ContactChannel[],
): NewCustomer {
  return {
    name: name.trim(),
    phone: phone.trim(),
    email: email.trim() || undefined,
    notifyBy: channels.includes(notifyBy) ? notifyBy : channels[0],
  }
}
