import type { CustomerSummary } from '../types'

/** Name and a phone link that starts a call on the phone. */
export function CustomerContact({
  customer,
  label = 'Cliente',
}: {
  readonly customer: Pick<CustomerSummary, 'name' | 'phone'>
  readonly label?: string
}) {
  // Only digits and "+" go into the tel: link.
  const dialable = customer.phone.replace(/[^\d+]/g, '')
  return (
    <p>
      {label}: {customer.name} ·{' '}
      <a href={`tel:${dialable}`} className="text-brand underline">
        {customer.phone}
      </a>
    </p>
  )
}
