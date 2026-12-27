import { CircleCheck } from 'lucide-react'
import type { PublicCompany } from '../../company'

/** What makes it easy to start. Only what this company really has. */
export function TrustList({ company }: { readonly company: PublicCompany }) {
  return (
    <ul aria-label="Al reservar" className="flex flex-wrap gap-x-7 gap-y-2 text-sm font-medium">
      {reasonsOf(company).map((reason) => (
        <li key={reason} className="flex items-center gap-2">
          <CircleCheck aria-hidden className="size-5 shrink-0 text-success" />
          {reason}
        </li>
      ))}
    </ul>
  )
}

function reasonsOf({ offerings, paymentMethods }: PublicCompany): string[] {
  const isPaidOnline =
    paymentMethods.includes('ONLINE') &&
    offerings.some(({ pricingMode }) => pricingMode === 'FIXED')
  const hasQuotes = offerings.some(({ pricingMode }) => pricingMode === 'QUOTED')
  return [
    'Sin crear una cuenta',
    isPaidOnline && `Pago con Mercado Pago${hasQuotes ? ' en los viajes' : ''}`,
    'Comprobante digital al confirmar',
  ].filter((reason) => reason !== false)
}
