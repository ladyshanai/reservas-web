import type { CustomerContact as Contact } from '../../../shared/booking/types'

export interface CustomerContactProps {
  readonly customer: Pick<Contact, 'name' | 'phone'> & { readonly email?: string | null }
  readonly label?: string
}

/** Name, a phone link that starts a call on the phone and, if the customer left it, the email. */
export function CustomerContact({ customer, label = 'Cliente' }: CustomerContactProps) {
  // Only digits and "+" go into the tel: link.
  const dialable = customer.phone.replace(/[^\d+]/g, '')
  return (
    <p>
      {label}: {customer.name} ·{' '}
      <a href={`tel:${dialable}`} className="text-brand underline">
        {customer.phone}
      </a>
      {customer.email && (
        <>
          {' · '}
          <a href={`mailto:${encodeURIComponent(customer.email)}`} className="text-brand underline">
            {customer.email}
          </a>
        </>
      )}
    </p>
  )
}
