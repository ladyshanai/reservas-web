import type { PublicCompany } from '../types'
import { ContactLinks } from './CompanyContact'
import { CancellationPolicy, ServiceTerms } from './CompanyTerms'

/** Bottom of every public page: who the company is, its conditions and how a booking is cancelled. */
export function CompanyFooter({ company }: { readonly company: PublicCompany }) {
  return (
    <div className="grid gap-6 md:grid-cols-3 md:gap-8">
      <section aria-labelledby="company-identity" className="flex min-w-0 flex-col gap-1.5">
        <h2 id="company-identity" className="font-semibold wrap-anywhere text-ink">
          {company.name}
        </h2>
        <p className="wrap-anywhere">{company.tagline ?? 'Reservas online.'}</p>
        <ContactLinks company={company} />
      </section>
      <ServiceTerms company={company} />
      <CancellationPolicy company={company} />
    </div>
  )
}
