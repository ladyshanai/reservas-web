import type { CustomerContact as Contact } from '../../../shared/booking/types'

export interface CustomerContactProps {
  readonly customer: Pick<Contact, 'name' | 'phone'> & { readonly email?: string | null }
  readonly label?: string
}

const LINK_CLASSES =
  'focus-ring rounded-sm font-medium text-brand underline-offset-2 hover:text-brand-hover hover:underline'

/** Name, a phone link that starts a call on the phone and, if the customer left it, the email. */
export function CustomerContact({ customer, label = 'Cliente' }: CustomerContactProps) {
  // Only digits and "+" go into the tel: link.
  const dialable = customer.phone.replace(/[^\d+]/g, '')
  return (
    <p className="text-sm text-ink">
      <span className="text-ink-muted">{label}:</span> {customer.name} ·{' '}
      <a href={`tel:${dialable}`} className={LINK_CLASSES}>
        {customer.phone}
      </a>
      {customer.email && (
        <>
          {' · '}
          <a href={`mailto:${encodeURIComponent(customer.email)}`} className={LINK_CLASSES}>
            {customer.email}
          </a>
        </>
      )}
    </p>
  )
}
