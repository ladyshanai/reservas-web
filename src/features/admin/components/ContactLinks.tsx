import type { CustomerContact as Contact } from '../../../shared/booking/types'

export type ContactData = Pick<Contact, 'phone'> & { readonly email?: string | null }

/** Taller on touch screens, so a call starts with one comfortable tap. */
const LINK_CLASSES =
  'focus-ring inline-flex items-center rounded-sm font-medium text-brand underline-offset-2 hover:text-brand-hover hover:underline pointer-coarse:min-h-11'

/** A phone link that starts a call and, if the customer left it, the email. */
export function ContactLinks({ customer }: { readonly customer: ContactData }) {
  // Only digits and "+" go into the tel: link.
  const dialable = customer.phone.replace(/[^\d+]/g, '')
  return (
    <span className="text-sm text-ink">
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
    </span>
  )
}
