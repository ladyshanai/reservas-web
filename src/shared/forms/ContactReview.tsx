import type { ContactChannel } from '../booking/types'
import { ReviewSection } from '../ui'
import { CONTACT_CHANNEL_LABELS, type CustomerFormValues } from './customer'

export interface ContactReviewProps {
  readonly customer: CustomerFormValues
  /** Messages the company sends: the chosen one is shown only if there was something to choose. */
  readonly channels: readonly ContactChannel[]
  readonly onEdit: () => void
}

/** The customer's own data, in the last step of a booking. */
export function ContactReview({ customer, channels, onEdit }: ContactReviewProps) {
  return (
    <ReviewSection
      title="Contacto"
      onEdit={onEdit}
      items={[
        { label: 'Nombre', value: customer.name },
        { label: 'Teléfono', value: customer.phone },
        customer.email !== '' && { label: 'Email', value: customer.email },
        channels.length > 1 && {
          label: 'Código por',
          value: CONTACT_CHANNEL_LABELS[customer.notifyBy],
        },
      ]}
    />
  )
}
