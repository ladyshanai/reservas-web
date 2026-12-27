import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { bookingCodeInHash, myBookingPath } from '../../../shared/booking/myBookingLink'
import { MY_BOOKING_PATH } from '../../../shared/routing/paths'
import {
  Alert,
  BackLink,
  Button,
  Card,
  CardHeader,
  PageContainer,
  PageHeader,
  Spinner,
} from '../../../shared/ui'
import { hasReceipt } from '../../receipts'
import { BookingDetails } from '../components/BookingDetails'
import { DeviceAccess } from '../components/DeviceAccess'
import { LookupForm } from '../components/LookupForm'
import { MyReceipt } from '../components/MyReceipt'
import { MyBookingsList, type BookingsTab } from '../components/MyBookingsList'
import { PublicBookingCard } from '../components/PublicBookingCard'
import { useBooking, useMyBookings } from '../hooks/useMyBooking'

/**
 * The bookings of this browser, or one of them (its code is in the hash of the URL). A booking this browser may not
 * manage only shows its status, until its customer types an access code.
 */
export function MyBookingPage() {
  const { hash } = useLocation()
  const navigate = useNavigate()
  const code = bookingCodeInHash(hash)
  const found = useBooking(code)
  const mine = useMyBookings()
  const [justForgot, setJustForgot] = useState(false)
  // It outlives the details: coming back from them, the list is as it was.
  const [tab, setTab] = useState<BookingsTab>('UPCOMING')
  const title = useRef<HTMLHeadingElement>(null)
  const opened = code !== null && found.data ? code : null
  const previous = useRef(opened)
  useEffect(() => {
    // The list and a booking are the same page for the router: the link that was pressed is gone.
    if (previous.current === opened) return
    previous.current = opened
    title.current?.focus({ preventScroll: true })
  }, [opened])

  const lookUp = (next: string) => {
    setJustForgot(false)
    // The same code that failed: the page does not change, so ask again.
    if (next === code) void found.refetch()
    else void navigate(myBookingPath(next))
  }

  if (code && found.data) {
    return (
      <PageContainer>
        <PageHeader
          titleRef={title}
          title="Tu reserva"
          before={<BackLink to={MY_BOOKING_PATH}>Mis reservas</BackLink>}
        />
        {found.data.access === 'FULL' ? (
          <>
            <BookingDetails found={found.data.booking} />
            {hasReceipt(found.data.booking.booking.status) && (
              <MyReceipt code={found.data.booking.booking.code} />
            )}
            <DeviceAccess
              code={found.data.booking.booking.code}
              onForgotten={() => {
                setJustForgot(true)
                void navigate(MY_BOOKING_PATH)
              }}
            />
          </>
        ) : (
          <PublicBookingCard key={code} booking={found.data.booking} />
        )}
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        before={<BackLink to="/">Volver al inicio</BackLink>}
        titleRef={title}
        title="Mis reservas"
        description="Consultá, pagá o cancelá tus reservas."
      />
      {justForgot && (
        <Alert tone="success">Listo: esta reserva ya no se puede abrir en este dispositivo.</Alert>
      )}
      {mine.data ? (
        <MyBookingsList bookings={mine.data} tab={tab} onTabChange={setTab} />
      ) : mine.isError ? (
        <>
          <Alert tone="error">No pudimos cargar tus reservas. {mine.error.message}</Alert>
          <Button
            variant="secondary"
            isLoading={mine.isFetching}
            onClick={() => void mine.refetch()}
          >
            Probar de nuevo
          </Button>
        </>
      ) : (
        <Spinner label="Cargando tus reservas…" className="justify-center py-10" />
      )}
      <Card padding="lg">
        <CardHeader
          title="¿No ves tu reserva?"
          description="Buscala con el código. Si la hiciste en otro dispositivo, vas a ver solo el estado hasta que ingreses un código de acceso."
        />
        <LookupForm
          key={code}
          initialCode={code}
          onSubmit={lookUp}
          isLoading={found.isFetching}
          error={found.error}
        />
      </Card>
    </PageContainer>
  )
}
