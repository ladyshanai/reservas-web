import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { RadioGroupField, TextField } from '../ui'
import { CONTACT_CHANNEL_LABELS, type CustomerFormValues } from './customer'

const CHANNEL_OPTIONS = Object.entries(CONTACT_CHANNEL_LABELS).map(([value, label]) => ({
  value,
  label,
}))

/** Any form with the customer's contact data under "customer". */
interface WithCustomer {
  customer: CustomerFormValues
}

export interface CustomerFieldsProps<T extends WithCustomer> {
  readonly register: UseFormRegister<T>
  readonly errors: FieldErrors<WithCustomer>
}

/** "Tus datos": who books, so the company can reach them. No account is needed. */
export function CustomerFields<T extends WithCustomer>({
  register,
  errors,
}: CustomerFieldsProps<T>) {
  // Every form that uses this component has the same "customer" shape.
  const registerField = register as unknown as UseFormRegister<WithCustomer>
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 text-lg font-bold">Tus datos</legend>
      <TextField
        label="Nombre y apellido"
        autoComplete="name"
        error={errors.customer?.name?.message}
        {...registerField('customer.name')}
      />
      <TextField
        label="Teléfono"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        hint="Celular con código de área, sin 0 ni 15. Con este teléfono y el código de reserva vas a poder consultarla."
        error={errors.customer?.phone?.message}
        {...registerField('customer.phone')}
      />
      <RadioGroupField
        legend="¿Por dónde te mandamos el código de reserva?"
        options={CHANNEL_OPTIONS}
        error={errors.customer?.notifyBy?.message}
        {...registerField('customer.notifyBy')}
      />
      <TextField
        label="Email (opcional)"
        type="email"
        autoComplete="email"
        error={errors.customer?.email?.message}
        {...registerField('customer.email')}
      />
    </fieldset>
  )
}
