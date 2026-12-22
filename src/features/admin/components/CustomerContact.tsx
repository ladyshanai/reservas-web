import type { CustomerContact as Contact } from '../../../shared/booking/types'
import { ContactLinks, type ContactData } from './ContactLinks'

export interface CustomerContactProps {
  readonly customer: Pick<Contact, 'name'> & ContactData
  readonly label?: string
}

/** Who to contact: name, phone and, if the customer left it, the email. */
export function CustomerContact({ customer, label = 'Cliente' }: CustomerContactProps) {
  return (
    <p className="text-sm text-ink">
      <span className="text-ink-muted">{label}:</span> {customer.name} ·{' '}
      <ContactLinks customer={customer} />
    </p>
  )
}
