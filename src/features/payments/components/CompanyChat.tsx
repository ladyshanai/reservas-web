import { MessageCircle } from 'lucide-react'
import { formatBookingCode } from '../../../shared/format/bookingCode'
import { whatsappUrl } from '../../../shared/format/phone'
import { buttonClasses } from '../../../shared/ui'
import { useCompany } from '../../company'

/** What the customer writes about: a transfer already made, how to pay, or a request without a price. */
type ChatSubject = 'TRANSFER' | 'PAY' | 'REQUEST'

const TEXTS: Record<
  ChatSubject,
  { readonly label: string; readonly message: (code: string) => string }
> = {
  TRANSFER: {
    label: 'Mandar el comprobante',
    message: (code) => `Hola, te mando el comprobante de la reserva ${code}.`,
  },
  PAY: {
    label: 'Escribirle a la empresa',
    message: (code) => `Hola, quiero pagar la reserva ${code}.`,
  },
  REQUEST: {
    label: 'Escribirle a la empresa',
    message: (code) => `Hola, te escribo por el pedido de cotización ${code}.`,
  },
}

export interface CompanyChatProps {
  readonly bookingCode: string
  readonly about: ChatSubject
}

/** Opens a chat with the code of the booking already written; nothing if the company publishes no WhatsApp. */
export function CompanyChat({ bookingCode, about }: CompanyChatProps) {
  const { data: company } = useCompany()
  const chatUrl = company?.whatsapp && whatsappUrl(company.whatsapp)
  if (!chatUrl) return null
  const { label, message } = TEXTS[about]
  return (
    <a
      href={`${chatUrl}?text=${encodeURIComponent(message(formatBookingCode(bookingCode)))}`}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClasses({ variant: 'secondary', fullWidth: true })}
    >
      <MessageCircle aria-hidden className="size-4 shrink-0" />
      {label}
    </a>
  )
}
