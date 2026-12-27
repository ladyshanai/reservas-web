import { z } from 'zod'

/** What gives access or decides where the money goes takes the password: an open session is not enough. */
export const currentPassword = z
  .string()
  .min(1, 'Ingresá tu contraseña')
  .max(72, 'La contraseña es muy larga')

export const passwordSchema = z.object({ currentPassword })

export type PasswordFormValues = z.infer<typeof passwordSchema>
