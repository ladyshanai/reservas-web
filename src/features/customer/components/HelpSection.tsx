import { MessageCircle } from 'lucide-react'
import { whatsappUrl } from '../../../shared/format/phone'
import { buttonClasses, Card } from '../../../shared/ui'
import { classNames } from '../../../shared/ui/classNames'

export interface HelpSectionProps {
  /** Published number of the company; without one there is nobody to write to, and nothing is shown. */
  readonly whatsapp: string | null
}

export function HelpSection({ whatsapp }: HelpSectionProps) {
  const chatUrl = whatsapp && whatsappUrl(whatsapp)
  if (!chatUrl) return null
  return (
    <section aria-labelledby="help">
      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div>
          <h2 id="help" className="text-lg font-semibold tracking-tight">
            ¿Necesitás ayuda?
          </h2>
          <p className="text-ink-muted">Escribinos y te ayudamos a reservar.</p>
        </div>
        <a
          href={chatUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={classNames(buttonClasses({ variant: 'secondary', size: 'lg' }), 'shrink-0')}
        >
          <MessageCircle aria-hidden className="size-5 shrink-0" />
          Abrir WhatsApp
        </a>
      </Card>
    </section>
  )
}
