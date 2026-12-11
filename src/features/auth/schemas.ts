import { z } from 'zod'

// Same limits as the backend (RegisterUserRequest / LoginRequest).
const PHONE_PATTERN = /^[0-9 +()-]{8,30}$/

const phone = z
  .string()
  .trim()
  .min(1, 'El teléfono es obligatorio')
  .regex(PHONE_PATTERN, 'El teléfono no es válido')

export const loginSchema = z.object({
  phone,
  password: z.string().min(1, 'La contraseña es obligatoria').max(72, 'La contraseña es muy larga'),
})

export type LoginFormValues = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, 'El nombre es obligatorio').max(120, 'El nombre es muy largo'),
    phone,
    email: z.union([z.literal(''), z.email('El email no es válido').max(254)]),
    password: z
      .string()
      .min(8, 'La contraseña debe tener entre 8 y 72 caracteres')
      .max(72, 'La contraseña debe tener entre 8 y 72 caracteres'),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden',
  })

export type RegisterFormValues = z.infer<typeof registerSchema>
