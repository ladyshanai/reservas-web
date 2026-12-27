import { Ban, CircleCheck, CircleX, Clock, FileText, Home, Ticket, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { BookingCodeCard } from '../../../shared/booking/BookingCodeCard'
import { BOOKING_STATUS_LABELS } from '../../../shared/booking/bookingStatus'
import { myBookingPath } from '../../../shared/booking/myBookingLink'
import { OutcomeHeader } from '../../../shared/booking/OutcomeHeader'
import { isPaidDirectly } from '../../../shared/booking/paymentMethods'
import type { BookingKind, ContactChannel } from '../../../shared/booking/types'
import { CONTACT_CHANNEL_LABELS } from '../../../shared/forms/customer'
import { formatDayTitle, formatTime } from '../../../shared/format/dates'
import { maskPhone } from '../../../shared/format/phone'
import {
  Alert,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  PageContainer,
  SummaryList,
} from '../../../shared/ui'
import { useMessageChannels } from '../../company'
import { CompanyChat, PaymentPrompt, RefundNotice, useTimeToPay } from '../../payments'
import { SERVICES } from '../../services/services'
import { heldPlace } from '../heldPlace'
import { useChangeBookingStatus } from '../hooks/useMyBooking'
import { receiptBookingOf } from '../receiptBooking'
import type { CustomerBooking } from '../types'
import { CancelBooking } from './CancelBooking'
import { InlineReceipt } from './MyReceipt'

export interface BookingOutcomeProps {
  readonly found: CustomerBooking
  /** Where the code of a booking just made was sent. */
  readonly codeSentBy?: ContactChannel | null
  /** Only after going to pay: asks the backend to check the payment again. */
  readonly onCheckAgain?: () => void
  /** Something else about a request just sent, e.g. its photos. */
  readonly children?: ReactNode
}

/** Where a booking stands right after making it or paying it. A request without a price is never shown as a booking. */
export function BookingOutcome(props: BookingOutcomeProps) {
  switch (props.found.booking.status) {
    case 'PENDING_PAYMENT':
      return <PendingPayment {...props} />
    case 'REQUESTED':
      return <RequestSent {...props} />
    case 'QUOTED':
      return <Quoted {...props} />
    case 'CONFIRMED':
    case 'PICKED_UP':
    case 'COMPLETED':
      return <Confirmed {...props} />
    case 'EXPIRED':
    case 'CANCELLED':
    case 'REJECTED':
      return <Closed {...props} />
  }
}

function PendingPayment({ found, codeSentBy, onCheckAgain }: BookingOutcomeProps) {
  const { booking, kind, paymentOptions } = found
  const changeStatus = useChangeBookingStatus(booking.code)
  const held = heldPlace(kind)
  const isTimeOver = useTimeToPay(booking) === 'OVER'
  return (
    <PageContainer>
      {isTimeOver ? (
        <OutcomeHeader icon={Clock} tone="warning" title="Verificando tu reserva" />
      ) : onCheckAgain ? (
        <OutcomeHeader icon={CircleX} tone="warning" title="El pago no se completó">
          No tenemos un pago aprobado. Todavía te guardamos {held}: podés intentarlo de nuevo.
        </OutcomeHeader>
      ) : (
        <OutcomeHeader icon={Wallet} tone="warning" title="Pagá para confirmar">
          Te guardamos {held}, pero todavía no es una reserva confirmada.
          {isPaidDirectly(paymentOptions) && ' Le pagás directamente a la empresa.'}
        </OutcomeHeader>
      )}
      <PaymentPrompt
        booking={booking}
        options={paymentOptions}
        held={held}
        isRetry={onCheckAgain !== undefined}
      >
        <TripData found={found} />
      </PaymentPrompt>
      {onCheckAgain && (
        <Button variant="secondary" fullWidth onClick={onCheckAgain}>
          Ya pagué: volver a verificar
        </Button>
      )}
      <Code found={found} codeSentBy={codeSentBy} />
      <CancelBooking
        found={found}
        label="Cancelar la reserva"
        question="¿Seguro que querés cancelar esta reserva?"
        changeStatus={changeStatus}
      />
      <Links found={found} />
    </PageContainer>
  )
}

function RequestSent({ found, codeSentBy, children }: BookingOutcomeProps) {
  const { code } = found.booking
  const sendsMessages = useMessageChannels().length > 0
  return (
    <PageContainer>
      <OutcomeHeader icon={FileText} tone="brand" title="Enviamos tu pedido" />
      <Alert tone="warning" title="Todavía no es una reserva confirmada.">
        La empresa va a ponerle precio y vos decidís si lo aceptás.
      </Alert>
      <Code found={found} codeSentBy={codeSentBy} />
      {children}
      <Card>
        <CardHeader title="Qué sigue" />
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-ink">
          <li>
            La empresa revisa el pedido y le pone precio. Mientras tanto podés agregar fotos desde
            Mis reservas.
          </li>
          <li>
            Entrás a Mis reservas para ver el precio.
            {!sendsMessages && ' No enviamos avisos automáticos.'}
          </li>
          <li>Si lo aceptás, queda confirmado y podés guardar el comprobante.</li>
        </ol>
      </Card>
      <Card>
        <TripData found={found} />
      </Card>
      <Links found={found} label="Ver mi pedido" isMain>
        <CompanyChat bookingCode={code} about="REQUEST" />
      </Links>
    </PageContainer>
  )
}

function Quoted({ found, children }: BookingOutcomeProps) {
  return (
    <PageContainer>
      <OutcomeHeader icon={FileText} tone="brand" title="Tu pedido ya tiene precio">
        Todavía no es una reserva confirmada: mirá el precio y decidí si lo aceptás.
      </OutcomeHeader>
      <Code found={found} />
      {children}
      <Links found={found} label="Ver el precio" isMain />
    </PageContainer>
  )
}

function Confirmed({ found, codeSentBy }: BookingOutcomeProps) {
  const { booking, paymentStatus } = found
  const sendsMessages = useMessageChannels().length > 0
  return (
    <PageContainer>
      <OutcomeHeader icon={CircleCheck} tone="success" title="Tu reserva está confirmada">
        {paymentStatus === 'APPROVED' && 'El pago está aprobado. '}
        {sendsMessages
          ? 'Guardá el comprobante para tenerlo a mano.'
          : 'Guardá el comprobante ahora: no enviamos mensajes automáticos.'}
      </OutcomeHeader>
      <RefundNotice status={paymentStatus} amount={booking.appliedPrice} />
      <Card className="flex flex-col gap-4">
        <InlineReceipt code={booking.code} />
      </Card>
      <Code found={found} codeSentBy={codeSentBy} />
      <Links found={found} />
    </PageContainer>
  )
}

const BOOK_AGAIN_PATHS: Record<BookingKind, string> = {
  DOOR_TO_DOOR: SERVICES.DOOR_TO_DOOR.bookingPath,
  PARCEL: SERVICES.PARCEL.bookingPath,
  EXCLUSIVE_TRIP: SERVICES.EXCLUSIVE.bookingPath,
}

function Closed({ found }: BookingOutcomeProps) {
  const { booking, kind, paymentStatus } = found
  const isExpired = booking.status === 'EXPIRED'
  return (
    <PageContainer>
      {isExpired ? (
        <OutcomeHeader icon={Clock} tone="neutral" title="Venció el tiempo para pagar">
          Ya no te guardamos {heldPlace(kind)}. Podés hacer una reserva nueva.
        </OutcomeHeader>
      ) : (
        <OutcomeHeader icon={Ban} tone="neutral" title="Esta reserva ya no está activa">
          Figura como {BOOKING_STATUS_LABELS[booking.status].toLowerCase()}.
          {paymentStatus === 'APPROVED' && ' Por el dinero que pagaste, consultá con la empresa.'}
        </OutcomeHeader>
      )}
      <RefundNotice status={paymentStatus} amount={booking.appliedPrice} />
      <Card>
        <TripData found={found} />
      </Card>
      <Links found={found}>
        <ButtonLink to={BOOK_AGAIN_PATHS[kind]} fullWidth>
          Elegir otra fecha
        </ButtonLink>
      </Links>
    </PageContainer>
  )
}

/** What was booked. The details of a parcel or an exclusive trip arrive with the whole booking. */
function TripData({ found }: { readonly found: CustomerBooking }) {
  const { service, date, time, route, quantity } = receiptBookingOf(found)
  const isWhole = found.kind === 'DOOR_TO_DOOR' || found.parcel || found.exclusiveTrip
  return (
    <SummaryList
      items={[
        { label: 'Servicio', value: service },
        {
          label: 'Fecha',
          value: `${formatDayTitle(date)}${time ? `, ${formatTime(time)} h` : ''}`,
        },
        route !== null && { label: 'Recorrido', value: route },
        isWhole && quantity,
        found.parcel && { label: 'Contenido', value: found.parcel.description },
      ]}
    />
  )
}

function Code({
  found: { booking },
  codeSentBy,
}: Pick<BookingOutcomeProps, 'found' | 'codeSentBy'>) {
  return (
    <div className="flex flex-col gap-2">
      <BookingCodeCard code={booking.code} />
      <p className="text-sm text-ink-muted">
        {codeSentBy
          ? `Te lo mandamos por ${CONTACT_CHANNEL_LABELS[codeSentBy]} al ${maskPhone(booking.customer.phone)}. Si no te llega, copialo.`
          : codeSentBy === null && 'Copiá el código: no enviamos mensajes automáticos.'}{' '}
        En este dispositivo ves todos los datos en «Mis reservas»; en otro, con el código ves solo
        el estado.
      </p>
    </div>
  )
}

function Links({
  found: { booking },
  label = 'Ver mi reserva',
  isMain = false,
  children,
}: {
  readonly found: CustomerBooking
  readonly label?: string
  /** It is what the customer should do next. */
  readonly isMain?: boolean
  readonly children?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      {!isMain && children}
      <ButtonLink
        to={myBookingPath(booking.code)}
        variant={isMain ? 'primary' : 'secondary'}
        icon={Ticket}
        fullWidth
      >
        {label}
      </ButtonLink>
      {isMain && children}
      <ButtonLink to="/" variant="ghost" icon={Home} fullWidth>
        Volver al inicio
      </ButtonLink>
    </div>
  )
}
