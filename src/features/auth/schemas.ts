import { z } from 'zod'
import { phoneField } from '../../shared/forms/customer'

// Same limits as the backend (LoginRequest).
const phone = phoneField('El teléfono es obligatorio')

export const loginSchema = z.object({
  phone,
  password: z.string().min(1, 'La contraseña es obligatoria').max(72, 'La contraseña es muy larga'),
})

export type LoginFormValues = z.infer<typeof loginSchema>
