import { z } from 'zod'
import { phoneField } from '../../shared/forms/customer'

// Same limits as the backend (LoginRequest).
const phone = phoneField('El teléfono es obligatorio')

export const loginSchema = z.object({
  phone,
  password: z.string().min(1, 'La contraseña es obligatoria').max(72, 'La contraseña es muy larga'),
})

export type LoginFormValues = z.infer<typeof loginSchema>

// Same limits as the backend (ChangePasswordRequest).
export const NEW_PASSWORD_MIN_LENGTH = 10

/** The new password, twice. */
const newPasswordFields = {
  newPassword: z
    .string()
    .min(1, 'Ingresá la contraseña nueva')
    .min(NEW_PASSWORD_MIN_LENGTH, `Usá al menos ${NEW_PASSWORD_MIN_LENGTH} caracteres`)
    .max(72, 'La contraseña es muy larga'),
  repeatedPassword: z.string().min(1, 'Repetí la contraseña nueva'),
}

const SAME_PASSWORD = {
  path: ['repeatedPassword'],
  message: 'Las contraseñas no coinciden',
  when: ({ value }: { value: unknown }) =>
    Boolean((value as { repeatedPassword?: string }).repeatedPassword),
}

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Ingresá tu contraseña actual')
      .max(72, 'La contraseña es muy larga'),
    ...newPasswordFields,
  })
  .refine((values) => values.repeatedPassword === values.newPassword, SAME_PASSWORD)

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>

export const choosePasswordSchema = z
  .object(newPasswordFields)
  .refine((values) => values.repeatedPassword === values.newPassword, SAME_PASSWORD)

export type ChoosePasswordFormValues = z.infer<typeof choosePasswordSchema>
