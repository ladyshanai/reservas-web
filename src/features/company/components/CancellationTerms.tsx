import { formatMoment, hoursBefore, isPastMoment } from '../../../shared/format/dates'
import { useCompany } from '../hooks/useCompany'

export interface CancellationTermsProps {
  /** Day of the departure, "YYYY-MM-DD". */
  readonly date: string
  /** "HH:mm" or "HH:mm:ss"; empty while the customer has not chosen it. */
  readonly time: string
}

/** Until when a booking can be cancelled, told before making it. Nothing if it is until it leaves. */
export function CancellationTerms({ date, time }: CancellationTermsProps) {
  const { data: company } = useCompany()
  const hours = company?.cancellationNoticeHours ?? 0
  if (hours === 0) return null
  return <p className="text-sm text-ink-muted">{termsText(hours, date, time)}</p>
}

function termsText(hours: number, date: string, time: string): string {
  const notice = hours === 1 ? '1 hora' : `${hours} horas`
  if (!time) {
    return `Una vez confirmada, podés cancelarla vos hasta ${notice} antes de salir. Después, comunicate con la empresa.`
  }
  const until = hoursBefore(date, time, hours)
  return isPastMoment(until)
    ? `Falta menos de ${notice} para salir: una vez confirmada, para cancelarla hay que comunicarse con la empresa.`
    : `Una vez confirmada, podés cancelarla vos hasta ${formatMoment(until)}. Después, comunicate con la empresa.`
}
