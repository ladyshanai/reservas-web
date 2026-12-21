import { Link, Navigate, useLocation } from 'react-router'
import { accessState, readConfirmation } from '../../../shared/booking/confirmation'
import { CONTACT_CHANNEL_LABELS } from '../../../shared/forms/customer'
import { formatBookingCode } from '../../../shared/format/bookingCode'
import { maskPhone } from '../../../shared/format/phone'
import { formatLongDate, formatTime } from '../../../shared/format/dates'
import { MY_BOOKING_PATH } from '../../../shared/routing/paths'
import { Card } from '../../../shared/ui'
import { PaymentPrompt } from '../../payments'

const LINK_CLASSES =
  'flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

/** Shown once after booking: the code is what the customer needs to come back. */
export function BookingConfirmationPage() {
  const location = useLocation()
  const confirmation = readConfirmation(location.state)
  if (!confirmation) {
    // Opened directly (no booking just made): the lookup page is the useful place.
    return <Navigate to={MY_BOOKING_PATH} replace />
  }
  const { booking, nextStep, codeSentBy } = confirmation
  const access = { code: booking.code, phone: booking.customer.phone }
  const awaitingPayment = booking.status === 'PENDING_PAYMENT'

  return (
    <Card className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">
        {awaitingPayment ? '¡Ya casi' : '¡Listo'}, {booking.customer.name}!
      </h1>
      <p>{nextStep}</p>
      <PaymentPrompt booking={booking} access={access} />
      <div className="rounded-lg bg-slate-100 p-4 text-center">
        <p className="text-sm text-slate-600">Tu código de reserva</p>
        <p className="font-mono text-3xl font-bold tracking-widest" aria-label="Código de reserva">
          {formatBookingCode(booking.code)}
        </p>
      </div>
      <p className="text-sm text-slate-700">
        Te lo mandamos por {CONTACT_CHANNEL_LABELS[codeSentBy]} al{' '}
        {maskPhone(booking.customer.phone)}. Si no te llega, anotalo o sacale una captura. Con el
        código y tu teléfono podés consultarla en “Mi reserva”.
      </p>
      <p className="text-slate-600 first-letter:uppercase">
        {booking.offeringName}, {formatLongDate(booking.date)}
        {booking.departureTime && `, ${formatTime(booking.departureTime)}`}
      </p>
      <Link
        to={MY_BOOKING_PATH}
        state={accessState(access)}
        className={`${LINK_CLASSES} ${awaitingPayment ? 'border border-brand bg-white text-brand' : 'bg-brand text-white'}`}
      >
        Ver mi reserva
      </Link>
      <Link to="/" className={`${LINK_CLASSES} border border-brand bg-white text-brand`}>
        Volver al inicio
      </Link>
    </Card>
  )
}
