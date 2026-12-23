import { Mail, MessageCircle } from 'lucide-react'
import { whatsappUrl } from '../../../shared/format/phone'
import type { PublicCompany } from '../types'

const LINK_CLASSES =
  'focus-ring inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg font-medium text-brand underline-offset-2 hover:text-brand-hover hover:underline'

/** How to reach the company; nothing when it does not publish any contact. */
export function CompanyContact({ company }: { readonly company: PublicCompany }) {
  const { whatsapp, email } = company
  const chatUrl = whatsapp && whatsappUrl(whatsapp)
  if (!chatUrl && !email) return null

  return (
    <address
      aria-label={`Contacto de ${company.name}`}
      className="flex min-w-0 flex-col not-italic sm:flex-row sm:gap-x-6"
    >
      {chatUrl && (
        <a href={chatUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASSES}>
          <MessageCircle aria-hidden className="size-4 shrink-0" />
          <span className="whitespace-nowrap">WhatsApp {whatsapp}</span>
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
