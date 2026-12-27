import { z } from 'zod'
import type { PaymentMethod } from '../../../shared/booking/paymentMethods'
import type { PaymentMethodSettings, PaymentMethodValues } from './types'

/** What customers read of each method. */
const TEXT_FIELDS = {
  ONLINE: [],
  TRANSFER: ['holder', 'alias', 'account', 'instructions'],
  CASH: ['instructions'],
} as const satisfies Record<PaymentMethod, readonly TextField[]>

type TextField = 'holder' | 'alias' | 'account' | 'instructions'

export interface PaymentMethodFormValues extends Record<TextField, string> {
  readonly enabled: boolean
  readonly currentPassword: string
}

export function hasField(method: PaymentMethod, field: TextField): boolean {
  return (TEXT_FIELDS[method] as readonly TextField[]).includes(field)
}

export function toFormValues(settings: PaymentMethodSettings): PaymentMethodFormValues {
  return {
    enabled: settings.enabled,
    holder: settings.holder ?? '',
    alias: settings.alias ?? '',
    account: settings.account ?? '',
    instructions: settings.instructions ?? '',
    currentPassword: '',
  }
}

/** It tells customers where to send their money, so changing it takes the password. */
export function changesDetails(
  settings: PaymentMethodSettings,
  values: Partial<PaymentMethodFormValues>,
): boolean {
  const saved = toFormValues(settings)
  return TEXT_FIELDS[settings.method].some((field) => (values[field] ?? '').trim() !== saved[field])
}

/** Same rules as the backend, which also checks the digits of the account and the password. */
export function paymentMethodSchema(settings: PaymentMethodSettings) {
  return z
    .object({
      enabled: z.boolean(),
      holder: z.string().trim().max(120, 'Usá hasta 120 caracteres'),
      alias: z
        .string()
        .trim()
        .regex(
          /^$|^[A-Za-z0-9.-]{6,20}$/,
          'El alias lleva entre 6 y 20 letras, números, puntos o guiones',
        ),
      account: z
        .string()
        .trim()
        .regex(/^$|^\d{22}$/, 'El CBU o CVU tiene 22 números, sin espacios'),
      instructions: z.string().trim().max(300, 'Usá hasta 300 caracteres'),
      currentPassword: z.string(),
    })
    .superRefine((values, context) => {
      const reject = (path: keyof PaymentMethodFormValues, message: string) =>
        context.addIssue({ code: 'custom', path: [path], message })
      if (settings.method === 'TRANSFER' && values.enabled) {
        if (!values.holder) reject('holder', 'Indicá el titular de la cuenta')
        if (!values.alias && !values.account) reject('alias', 'Indicá el alias, o el CBU o CVU')
      }
      if (changesDetails(settings, values) && !values.currentPassword) {
        reject('currentPassword', 'Ingresá tu contraseña para guardar estos datos')
      }
    })
}

export function toRequest(
  settings: PaymentMethodSettings,
  { enabled, currentPassword, ...texts }: PaymentMethodFormValues,
): PaymentMethodValues {
  return {
    enabled,
    ...Object.fromEntries(TEXT_FIELDS[settings.method].map((field) => [field, texts[field]])),
    ...(changesDetails(settings, texts) && { currentPassword }),
  }
}
