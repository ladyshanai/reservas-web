import { useEffect, useRef } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { accessState, readAccess } from '../../../shared/booking/confirmation'
import { formatBookingCode } from '../../../shared/format/bookingCode'
import { MY_BOOKING_PATH } from '../../../shared/routing/paths'
import { Alert, Card } from '../../../shared/ui'
import { useConfirmPayment } from '../hooks/usePayments'

const LINK_CLASSES =
  'flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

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
    <Link
      to={MY_BOOKING_PATH}
      state={access?.code === code ? accessState(access) : undefined}
      className={`${LINK_CLASSES} bg-brand text-white`}
    >
      Ver mi reserva
    </Link>
  )

  if (!code) {
    return (
      <Card className="flex flex-col gap-4">
        <Alert tone="error">Falta el código de la reserva.</Alert>
        {myBookingLink}
      </Card>
    )
  }

  return (
    <Card className="flex flex-col gap-4">
      {(confirm.isIdle || confirm.isPending) && (
        <p className="text-slate-600">Estamos verificando tu pago…</p>
      )}
      {confirm.isError && (
        <>
          <h1 className="text-xl font-bold">No pudimos confirmar el pago</h1>
          <Alert tone="error">{confirm.error.message}</Alert>
        </>
      )}
      {confirm.isSuccess && (
        <>
          <h1 className="text-xl font-bold">¡Pago aprobado!</h1>
          <p>Tu reserva quedó confirmada.</p>
          <div className="rounded-lg bg-slate-100 p-4 text-center">
            <p className="text-sm text-slate-600">Tu código de reserva</p>
            <p
              className="font-mono text-3xl font-bold tracking-widest"
              aria-label="Código de reserva"
            >
              {formatBookingCode(confirm.data.bookingCode)}
            </p>
          </div>
        </>
      )}
      {!confirm.isPending && !confirm.isIdle && (
        <>
          {myBookingLink}
          <Link to="/" className={`${LINK_CLASSES} border border-brand bg-white text-brand`}>
            Volver al inicio
          </Link>
        </>
      )}
    </Card>
  )
}
