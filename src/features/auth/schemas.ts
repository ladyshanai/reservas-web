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

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Ingresá tu contraseña actual')
      .max(72, 'La contraseña es muy larga'),
    newPassword: z
      .string()
      .min(1, 'Ingresá la contraseña nueva')
      .min(NEW_PASSWORD_MIN_LENGTH, `Usá al menos ${NEW_PASSWORD_MIN_LENGTH} caracteres`)
      .max(72, 'La contraseña es muy larga'),
    repeatedPassword: z.string().min(1, 'Repetí la contraseña nueva'),
  })
  .refine((values) => values.repeatedPassword === values.newPassword, {
    path: ['repeatedPassword'],
    message: 'Las contraseñas no coinciden',
    when: ({ value }) => Boolean((value as { repeatedPassword?: string }).repeatedPassword),
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>
