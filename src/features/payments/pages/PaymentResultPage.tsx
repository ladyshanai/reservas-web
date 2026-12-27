import { Clock, MonitorSmartphone, RefreshCw, Ticket, WifiOff } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { ApiError } from '../../../shared/api'
import { myBookingPath } from '../../../shared/booking/myBookingLink'
import { OutcomeHeader } from '../../../shared/booking/OutcomeHeader'
import { MY_BOOKING_PATH } from '../../../shared/routing/paths'
import { Alert, Button, ButtonLink, PageContainer, Spinner } from '../../../shared/ui'
import { useConfirmPayment } from '../hooks/usePayments'

export interface PaymentResultPageProps {
  /** The booking as the backend has it once the payment was checked; this feature does not know bookings. */
  readonly renderOutcome: (code: string, checkAgain: () => void) => ReactNode
}

/** The backend checked the payment, whatever it found: the booking tells the rest. */
function isAnswered(error: Error | null): boolean {
  return error instanceof ApiError && error.status === 422
}

/** The customer comes back from the payment page, which proves nothing: the backend asks the provider. */
export function PaymentResultPage({ renderOutcome }: PaymentResultPageProps) {
  const [params] = useSearchParams()
  const code = params.get('codigo') ?? ''
  const { mutate, data, error, isPending, isIdle } = useConfirmPayment()
  const { key: visit } = useLocation()
  const askedVisit = useRef<string>(null)

  useEffect(() => {
    // Once per visit, also when paying again comes back to this same page (StrictMode mounts twice in development); the backend is idempotent anyway.
    if (code && askedVisit.current !== visit) {
      askedVisit.current = visit
      mutate(code)
    }
  }, [code, visit, mutate])

  const checkAgain = () => mutate(code)
  const myBookingLink = (
    <ButtonLink
      to={code ? myBookingPath(code) : MY_BOOKING_PATH}
      variant="secondary"
      icon={Ticket}
      fullWidth
    >
      Ver mi reserva
    </ButtonLink>
  )

  if (!code) {
    return (
      <PageContainer>
        <Alert tone="error">Falta el código de la reserva.</Alert>
        {myBookingLink}
      </PageContainer>
    )
  }
  if (isIdle || isPending) {
    return (
      <PageContainer>
        <Spinner label="Estamos verificando tu pago…" className="justify-center py-16" />
      </PageContainer>
    )
  }
  if (data?.status === 'PENDING_PAYMENT') {
    return (
      <PageContainer>
        <OutcomeHeader icon={Clock} tone="warning" title="Tu pago está en revisión">
          Mercado Pago todavía no lo aprobó. No pagues de nuevo: si lo aprueba a tiempo, tu reserva
          se confirma sola.
        </OutcomeHeader>
        <Button size="lg" fullWidth icon={RefreshCw} onClick={checkAgain}>
          Volver a verificar
        </Button>
        {myBookingLink}
      </PageContainer>
    )
  }
  // Mercado Pago may come back to another browser: this one has no access to the booking.
  if (error instanceof ApiError && error.status === 404) {
    return (
      <PageContainer>
        <OutcomeHeader icon={MonitorSmartphone} tone="brand" title="Seguí desde donde reservaste">
          En este navegador no podemos mostrarte el pago. Si se aprobó, tu reserva se confirma sola:
          mirá su estado en «Mis reservas».
        </OutcomeHeader>
        {myBookingLink}
      </PageContainer>
    )
  }
  if (error && !isAnswered(error)) {
    return (
      <PageContainer>
        <OutcomeHeader icon={WifiOff} tone="warning" title="No pudimos consultar el pago">
          Todavía no sabemos si se aprobó. No pagues de nuevo hasta verificarlo.
        </OutcomeHeader>
        <Alert tone="error">{error.message}</Alert>
        <Button size="lg" fullWidth icon={RefreshCw} onClick={checkAgain}>
          Volver a verificar
        </Button>
        {myBookingLink}
      </PageContainer>
    )
  }
  return <>{renderOutcome(code, checkAgain)}</>
}
