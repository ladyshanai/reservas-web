import {
  Ban,
  CircleCheck,
  CircleX,
  Clock,
  Home,
  MonitorSmartphone,
  RefreshCw,
  Ticket,
} from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { BOOKING_STATUS_LABELS, type BookingStatus } from '../../../shared/booking/bookingStatus'
import { BookingCodeCard } from '../../../shared/booking/BookingCodeCard'
import { PAID_BOOKING_STEPS } from '../../../shared/booking/bookingSteps'
import { myBookingPath } from '../../../shared/booking/myBookingLink'
import { MY_BOOKING_PATH } from '../../../shared/routing/paths'
import { ApiError } from '../../../shared/api'
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  PageContainer,
  Spinner,
  Stepper,
} from '../../../shared/ui'
import { useConfirmPayment } from '../hooks/usePayments'

/** Statuses of a paid booking that stands. Paid and cancelled later, it is not good news any more. */
const STANDING: ReadonlySet<BookingStatus> = new Set(['CONFIRMED', 'PICKED_UP', 'COMPLETED'])

export interface PaymentResultPageProps {
  /** The receipt belongs to the booking, which this feature does not know. */
  readonly renderReceipt: (code: string) => ReactNode
}

/** The customer comes back from the payment page, which proves nothing: the backend asks the provider. */
export function PaymentResultPage({ renderReceipt }: PaymentResultPageProps) {
  const [params] = useSearchParams()
  const code = params.get('codigo') ?? ''
  const confirm = useConfirmPayment()
  const asked = useRef(false)
  const result = confirm.data
  const isApproved = result !== undefined && STANDING.has(result.status)
  const isUnderReview = result?.status === 'PENDING_PAYMENT'
  const isClosed = result !== undefined && !isApproved && !isUnderReview
  // Mercado Pago may come back to another browser: this one has no access to the booking.
  const isElsewhere = confirm.error instanceof ApiError && confirm.error.status === 404

  useEffect(() => {
    // Once per visit (StrictMode mounts twice in development); the backend is idempotent anyway.
    if (code && !asked.current) {
      asked.current = true
      confirm.mutate(code)
    }
  }, [code, confirm])

  const myBookingLink = (
    <ButtonLink
      to={code ? myBookingPath(code) : MY_BOOKING_PATH}
      variant={isApproved ? 'secondary' : 'primary'}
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
      {isApproved && <Stepper steps={PAID_BOOKING_STEPS} current={PAID_BOOKING_STEPS.length - 1} />}
      <Card padding="lg" className="flex flex-col gap-6">
        {(confirm.isIdle || confirm.isPending) && (
          <Spinner label="Estamos verificando tu pago…" className="justify-center py-6" />
        )}
        {isElsewhere && (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
              <MonitorSmartphone aria-hidden className="size-7" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">Seguí desde donde reservaste</h1>
            <p className="text-ink-muted">
              En este navegador no podemos mostrarte el pago. Si se aprobó, tu reserva se confirma
              sola: mirá su estado en «Mi reserva».
            </p>
          </div>
        )}
        {confirm.isError && !isElsewhere && (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger">
              <CircleX aria-hidden className="size-7" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">No pudimos confirmar el pago</h1>
            <Alert tone="error">{confirm.error.message}</Alert>
          </div>
        )}
        {isUnderReview && (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-warning-soft text-warning-ink">
              <Clock aria-hidden className="size-7" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">Tu pago está en revisión</h1>
            <p className="text-ink-muted">
              Mercado Pago todavía no lo aprobó. No pagues de nuevo: si lo aprueba a tiempo, tu
              reserva se confirma sola.
            </p>
            <Button variant="secondary" icon={RefreshCw} onClick={() => confirm.mutate(code)}>
              Consultar de nuevo
            </Button>
          </div>
        )}
        {isClosed && (
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-warning-soft text-warning-ink">
              <Ban aria-hidden className="size-7" />
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">
              Esta reserva ya no está activa
            </h1>
            <p className="text-ink-muted">
              Figura como {BOOKING_STATUS_LABELS[result.status].toLowerCase()}. Por el dinero que
              pagaste, consultá con la empresa.
            </p>
          </div>
        )}
        {isApproved && (
          <>
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
                <CircleCheck aria-hidden className="size-7" />
              </span>
              <h1 className="text-2xl font-semibold tracking-tight">¡Pago aprobado!</h1>
              <p className="text-ink-muted">Tu reserva quedó confirmada.</p>
            </div>
            <BookingCodeCard code={result.bookingCode} />
          </>
        )}
        {!confirm.isPending && !confirm.isIdle && (
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            {isApproved && renderReceipt(result.bookingCode)}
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
