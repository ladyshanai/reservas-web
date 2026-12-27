import { CalendarDays, CircleCheck, Clock, Home, MessageCircle, Ticket } from 'lucide-react'
import { Navigate, useLocation } from 'react-router'
import { BookingCodeCard } from '../../../shared/booking/BookingCodeCard'
import { PAID_BOOKING_STEPS, QUOTED_BOOKING_STEPS } from '../../../shared/booking/bookingSteps'
import { readConfirmation } from '../../../shared/booking/confirmation'
import { myBookingPath } from '../../../shared/booking/myBookingLink'
import type { ContactChannel } from '../../../shared/booking/types'
import { CONTACT_CHANNEL_LABELS } from '../../../shared/forms/customer'
import { maskPhone } from '../../../shared/format/phone'
import { formatTime, formatWeekdayDate } from '../../../shared/format/dates'
import { MY_BOOKING_PATH } from '../../../shared/routing/paths'
import { ButtonLink, Card, DetailList, PageContainer, Stepper } from '../../../shared/ui'
import { PaymentPrompt } from '../../payments'

/** It never says that a message was sent when the company sends none. */
function codeNotice(codeSentBy: ContactChannel | null, phone: string): string {
  return codeSentBy === null
    ? 'Copiá el código o sacale una captura: no enviamos mensajes automáticos.'
    : `Te lo mandamos por ${CONTACT_CHANNEL_LABELS[codeSentBy]} al ${maskPhone(phone)}. Si no te llega, anotalo o sacale una captura.`
}

/** Shown once after booking: the code is what the customer needs to come back. */
export function BookingConfirmationPage() {
  const location = useLocation()
  const confirmation = readConfirmation(location.state)
  if (!confirmation) {
    // Opened directly (no booking just made): the lookup page is the useful place.
    return <Navigate to={MY_BOOKING_PATH} replace />
  }
  const { booking, paymentOptions, nextStep, codeSentBy } = confirmation
  const awaitingPayment = booking.status === 'PENDING_PAYMENT'
  // Paid bookings stop at "Pago"; a quoted request has reached its last step.
  const stepper = awaitingPayment
    ? { steps: PAID_BOOKING_STEPS, current: 2 }
    : { steps: QUOTED_BOOKING_STEPS, current: QUOTED_BOOKING_STEPS.length - 1 }
  const StatusIcon = awaitingPayment ? Clock : CircleCheck

  return (
    <PageContainer>
      <Stepper steps={stepper.steps} current={stepper.current} />
      <Card padding="lg" className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span
            className={`flex size-14 items-center justify-center rounded-full ${awaitingPayment ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'}`}
          >
            <StatusIcon aria-hidden className="size-7" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight">
            {awaitingPayment ? '¡Ya casi' : '¡Listo'}, {booking.customer.name}!
          </h1>
          <p className="text-ink-muted">{nextStep}</p>
        </div>

        <PaymentPrompt booking={booking} options={paymentOptions} />
        <BookingCodeCard code={booking.code} />

        <DetailList
          items={[
            { icon: Ticket, label: 'Servicio', value: booking.offeringName },
            {
              icon: CalendarDays,
              label: 'Fecha',
              value: `${formatWeekdayDate(booking.date)}${booking.departureTime ? `, ${formatTime(booking.departureTime)}` : ''}`,
            },
            {
              icon: MessageCircle,
              label: 'Aviso',
              value: `${codeNotice(codeSentBy, booking.customer.phone)} En este dispositivo la ves completa en “Mi reserva”; en otro, con el código ves solo el estado.`,
            },
          ]}
        />

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <ButtonLink
            to={myBookingPath(booking.code)}
            variant={awaitingPayment ? 'secondary' : 'primary'}
            icon={Ticket}
          >
            Ver mi reserva
          </ButtonLink>
          <ButtonLink to="/" variant="secondary" icon={Home}>
            Volver al inicio
          </ButtonLink>
        </div>
      </Card>
    </PageContainer>
  )
}
