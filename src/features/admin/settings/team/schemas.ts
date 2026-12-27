import { z } from 'zod'
import { requiredText } from '../../../../shared/forms/fieldRules'
import { customerPhoneField } from '../../../../shared/forms/customer'
import { currentPassword } from '../passwordSchema'

// Same limits as the backend (InviteMemberRequest).
export const inviteSchema = z.object({
  name: requiredText('El nombre es obligatorio', 120),
  phone: customerPhoneField('El teléfono es obligatorio'),
  role: z.enum(['OPERATOR', 'ADMIN']),
  currentPassword,
})

export type InviteFormValues = z.infer<typeof inviteSchema>
