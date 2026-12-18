import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { TextField } from '../ui'
import type { CustomerFormValues } from './customer'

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
        hint="Con este teléfono y el código de reserva vas a poder consultarla."
        error={errors.customer?.phone?.message}
        {...registerField('customer.phone')}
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
