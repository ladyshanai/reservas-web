import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { FormSection, RadioGroupField, TextField } from '../ui'
import { CONTACT_CHANNEL_LABELS, type BookedBy, type CustomerFormValues } from './customer'
import { PhoneField } from './PhoneField'

const CHANNEL_OPTIONS = Object.entries(CONTACT_CHANNEL_LABELS).map(([value, label]) => ({
  value,
  label,
}))

/** Any form with the customer's contact data under "customer". */
interface WithCustomer {
  customer: CustomerFormValues
}

const TEXTS: Record<BookedBy, { title: string; phoneHint: string; channel: string }> = {
  CUSTOMER: {
    title: 'Tus datos',
    phoneHint: 'Con este teléfono y el código de reserva vas a poder consultarla.',
    channel: '¿Por dónde te mandamos el código de reserva?',
  },
  COMPANY: {
    title: 'Datos del cliente',
    phoneHint: 'Con este teléfono y el código, el cliente consulta y paga su reserva.',
    channel: '¿Por dónde le mandamos el código de reserva?',
  },
}

export interface CustomerFieldsProps<T extends WithCustomer> {
  readonly register: UseFormRegister<T>
  readonly errors: FieldErrors<WithCustomer>
  readonly bookedBy?: BookedBy
}

/** Who travels or sends, so the company can reach them. No account is needed. */
export function CustomerFields<T extends WithCustomer>({
  register,
  errors,
  bookedBy = 'CUSTOMER',
}: CustomerFieldsProps<T>) {
  // Every form that uses this component has the same "customer" shape.
  const registerField = register as unknown as UseFormRegister<WithCustomer>
  const texts = TEXTS[bookedBy]
  // The browser would fill in the data of whoever is typing, not the customer's.
  const autoComplete = (field: string) => (bookedBy === 'CUSTOMER' ? field : 'off')
  return (
    <FormSection title={texts.title}>
      <TextField
        label="Nombre y apellido"
        autoComplete={autoComplete('name')}
        error={errors.customer?.name?.message}
        {...registerField('customer.name')}
      />
      <PhoneField
        hint={texts.phoneHint}
        autoComplete={autoComplete('tel')}
        error={errors.customer?.phone?.message}
        {...registerField('customer.phone')}
      />
      <RadioGroupField
        legend={texts.channel}
        options={CHANNEL_OPTIONS}
        error={errors.customer?.notifyBy?.message}
        {...registerField('customer.notifyBy')}
      />
      <TextField
        label="Email (opcional)"
        type="email"
        autoComplete={autoComplete('email')}
        error={errors.customer?.email?.message}
        {...registerField('customer.email')}
      />
    </FormSection>
  )
}
