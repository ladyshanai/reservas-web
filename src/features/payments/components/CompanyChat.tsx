import { MessageCircle } from 'lucide-react'
import { formatBookingCode } from '../../../shared/format/bookingCode'
import { whatsappUrl } from '../../../shared/format/phone'
import { buttonClasses } from '../../../shared/ui'
import { useCompany } from '../../company'

export interface CompanyChatProps {
  readonly bookingCode: string
  readonly isTransfer: boolean
}

/** Opens a chat with the code of the booking already written; nothing if the company publishes no WhatsApp. */
export function CompanyChat({ bookingCode, isTransfer }: CompanyChatProps) {
  const { data: company } = useCompany()
  const chatUrl = company?.whatsapp && whatsappUrl(company.whatsapp)
  if (!chatUrl) return null
  const code = formatBookingCode(bookingCode)
  const message = isTransfer
    ? `Hola, te mando el comprobante de la reserva ${code}.`
    : `Hola, quiero pagar la reserva ${code}.`
  return (
    <a
      href={`${chatUrl}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClasses({ variant: 'secondary', fullWidth: true })}
    >
      <MessageCircle aria-hidden className="size-4 shrink-0" />
      {isTransfer ? 'Mandar el comprobante' : 'Escribirle a la empresa'}
    </a>
  )
}
