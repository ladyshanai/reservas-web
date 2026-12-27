import { Mail, MessageCircle } from 'lucide-react'
import { whatsappUrl } from '../../../shared/format/phone'
import type { PublicCompany } from '../types'

const LINK_CLASSES =
  'focus-ring inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg font-medium text-brand underline underline-offset-4 hover:text-brand-hover'

export interface CompanyContactProps {
  readonly company: PublicCompany
}

/** How to reach the company, with its title; nothing when it does not publish any contact. */
export function CompanyContact({ company }: CompanyContactProps) {
  if (!chatUrlOf(company) && !company.email) return null
  return (
    <section aria-labelledby="company-contact" className="flex min-w-0 flex-col gap-1">
      <h2 id="company-contact" className="font-semibold text-ink">
        Contacto
      </h2>
      <ContactLinks company={company} />
    </section>
  )
}

/** Only the links, for a place that already says whose they are. */
export function ContactLinks({ company }: CompanyContactProps) {
  const { whatsapp, email } = company
  const chatUrl = chatUrlOf(company)
  if (!chatUrl && !email) return null
  return (
    <address
      aria-label={`Contacto de ${company.name}`}
      className="flex min-w-0 flex-col items-start not-italic"
    >
      {chatUrl && (
        <a href={chatUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASSES}>
          <MessageCircle aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0">
            WhatsApp <span className="whitespace-nowrap">{whatsapp}</span>
          </span>
        </a>
      )}
      {email && (
        <a href={`mailto:${encodeURIComponent(email)}`} className={LINK_CLASSES}>
          <Mail aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0 break-all">{email}</span>
        </a>
      )}
    </address>
  )
}

function chatUrlOf({ whatsapp }: PublicCompany): string | null {
  return whatsapp && whatsappUrl(whatsapp)
}
