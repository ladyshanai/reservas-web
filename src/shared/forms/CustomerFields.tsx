import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import type { ContactChannel } from '../booking/types'
import { FormSection, RadioGroupField, TextField } from '../ui'
import { CONTACT_CHANNEL_LABELS, type BookedBy, type CustomerFormValues } from './customer'
import { PhoneField } from './PhoneField'

/** Any form with the customer's contact data under "customer". */
interface WithCustomer {
  customer: CustomerFormValues
}

const TEXTS: Record<BookedBy, { title: string; phoneHint: string; channel: string }> = {
  CUSTOMER: {
    title: 'Tus datos',
    phoneHint: 'La empresa lo usa para coordinar con vos.',
    channel: '¿Por dónde te mandamos el código de reserva?',
  },
  COMPANY: {
    title: 'Datos del cliente',
    phoneHint: 'Para coordinar con el cliente.',
    channel: '¿Por dónde le mandamos el código de reserva?',
  },
}

export interface CustomerFieldsProps<T extends WithCustomer> {
  readonly register: UseFormRegister<T>
  readonly errors: FieldErrors<WithCustomer>
  readonly bookedBy?: BookedBy
  /** When the page title already says whose data it is. */
  readonly isTitleHidden?: boolean
  /** Messages the company sends; it asks for one only if there is something to choose. */
  readonly channels: readonly ContactChannel[]
}

/** Who travels or sends, so the company can reach them. No account is needed. */
export function CustomerFields<T extends WithCustomer>({
  register,
  errors,
  bookedBy = 'CUSTOMER',
  isTitleHidden = false,
  channels,
}: CustomerFieldsProps<T>) {
  // Every form that uses this component has the same "customer" shape.
  const registerField = register as unknown as UseFormRegister<WithCustomer>
  const texts = TEXTS[bookedBy]
  // The browser would fill in the data of whoever is typing, not the customer's.
  const autoComplete = (field: string) => (bookedBy === 'CUSTOMER' ? field : 'off')
  return (
    <FormSection title={isTitleHidden ? undefined : texts.title}>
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
      {channels.length > 1 && (
        <RadioGroupField
          legend={texts.channel}
          options={channels.map((value) => ({ value, label: CONTACT_CHANNEL_LABELS[value] }))}
          error={errors.customer?.notifyBy?.message}
          {...registerField('customer.notifyBy')}
        />
      )}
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
