import { CircleCheck, CircleX, Home, Ticket } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { BookingCodeCard } from '../../../shared/booking/BookingCodeCard'
import { PAID_BOOKING_STEPS } from '../../../shared/booking/bookingSteps'
import { accessState, readAccess } from '../../../shared/booking/confirmation'
import { MY_BOOKING_PATH } from '../../../shared/routing/paths'
import { Alert, ButtonLink, Card, PageContainer, Spinner, Stepper } from '../../../shared/ui'
import { useConfirmPayment } from '../hooks/usePayments'

/** The customer comes back from the payment page: the backend checks the payment with the provider. */
export function PaymentResultPage() {
  const [params] = useSearchParams()
  const location = useLocation()
  const code = params.get('codigo') ?? ''
  const access = readAccess(location.state)
  const confirm = useConfirmPayment()
  const asked = useRef(false)

  useEffect(() => {
    // Once per visit (StrictMode mounts twice in development); the backend is idempotent anyway.
    if (code && !asked.current) {
      asked.current = true
      confirm.mutate(code)
    }
  }, [code, confirm])

  const myBookingLink = (
    <ButtonLink
      to={MY_BOOKING_PATH}
      state={access?.code === code ? accessState(access) : undefined}
      icon={Ticket}
    >
      Ver mi reserva
    </ButtonLink>
  )

  if (!code) {
    return (
      <PageContainer>
        <Card padding="lg" className="flex flex-col gap-4">
          <Alert tone="error">Falta el código de la reserva.</Alert>
          <div>{myBookingLink}</div>
        </Card>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      {confirm.isSuccess && (
        <Stepper steps={PAID_BOOKING_STEPS} current={PAID_BOOKING_STEPS.length - 1} />
      )}
      <Card padding="lg" className="flex flex-col gap-6">
        {(confirm.isIdle || confirm.isPending) && (
          <Spinner label="Estamos verificando tu pago…" className="justify-center py-6" />
        )}
        {confirm.isError && (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger">
              <CircleX aria-hidden className="size-7" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">No pudimos confirmar el pago</h1>
            <Alert tone="error">{confirm.error.message}</Alert>
          </div>
        )}
        {confirm.isSuccess && (
          <>
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
                <CircleCheck aria-hidden className="size-7" />
              </span>
              <h1 className="text-2xl font-semibold tracking-tight">¡Pago aprobado!</h1>
              <p className="text-ink-muted">Tu reserva quedó confirmada.</p>
            </div>
            <BookingCodeCard code={confirm.data.bookingCode} />
          </>
        )}
        {!confirm.isPending && !confirm.isIdle && (
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            {myBookingLink}
            <ButtonLink to="/" variant="secondary" icon={Home}>
              Volver al inicio
            </ButtonLink>
          </div>
        )}
      </Card>
    </PageContainer>
  )
}
