import { PAYMENT_METHOD_LABELS } from '../../../shared/booking/paymentMethods'
import type { PublicCompany, PublicOffering } from '../types'

const ANY_OF = new Intl.ListFormat('es', { style: 'long', type: 'disjunction' })
const ALL_OF = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' })

interface CompanyTermsProps {
  readonly company: PublicCompany
}

/** Conditions of its services: how each one is paid, from its settings, and then what the company wrote. */
export function ServiceTerms({ company }: CompanyTermsProps) {
  const lines = paymentTexts(company)
  if (lines.length === 0 && !company.terms) return null
  return (
    <section aria-labelledby="service-terms" className="flex min-w-0 flex-col gap-1.5">
      <h2 id="service-terms" className="font-semibold text-ink">
        Condiciones del servicio
      </h2>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {company.terms && <p className="wrap-anywhere whitespace-pre-line">{company.terms}</p>}
    </section>
  )
}

/** Until when a booking can be cancelled, from the settings of the company. */
export function CancellationPolicy({ company }: CompanyTermsProps) {
  return (
    <section aria-labelledby="cancellation-policy" className="flex min-w-0 flex-col gap-1.5">
      <h2 id="cancellation-policy" className="font-semibold text-ink">
        Cancelaciones
      </h2>
      <p>{cancellationText(company.cancellationNoticeHours)}</p>
    </section>
  )
}

function cancellationText(hours: number): string {
  if (hours === 0) return 'Podés cancelar una reserva confirmada hasta la hora de salida.'
  const notice = hours === 1 ? '1 hora' : `${hours} horas`
  return `Podés cancelar una reserva confirmada hasta ${notice} antes de la salida.`
}

/** Only about what it offers now, with the names it gave to its services. */
function paymentTexts({ offerings, paymentMethods }: PublicCompany): string[] {
  const fixed = offerings.filter(({ pricingMode }) => pricingMode === 'FIXED')
  const quoted = offerings.filter(({ pricingMode }) => pricingMode === 'QUOTED')
  const methods = paymentMethods.map((method) =>
    method === 'ONLINE'
      ? PAYMENT_METHOD_LABELS[method]
      : PAYMENT_METHOD_LABELS[method].toLowerCase(),
  )
  return [
    fixed.length > 0 && `${names(fixed)}: se paga con ${ANY_OF.format(methods)}.`,
    quoted.length > 0 && `${names(quoted)}: te pasamos el precio antes de confirmar.`,
  ].filter((text) => text !== false)
}

function names(offerings: readonly PublicOffering[]): string {
  return ALL_OF.format(offerings.map(({ name }) => name))
}
