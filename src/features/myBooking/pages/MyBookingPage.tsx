import { useState } from 'react'
import { Search } from 'lucide-react'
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
} from '../../../shared/ui'
import { hasReceipt } from '../../receipts'
import { BookingDetails } from '../components/BookingDetails'
import { DeviceAccess } from '../components/DeviceAccess'
import { LookupForm } from '../components/LookupForm'
import { MyReceipt } from '../components/MyReceipt'
import { MyBookingsList } from '../components/MyBookingsList'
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

  const lookUp = (next: string) => {
    setJustForgot(false)
    // The same code that failed: the page does not change, so ask again.
    if (next === code) void found.refetch()
    else void navigate(myBookingPath(next))
  }
  const showSearch = () => void navigate(MY_BOOKING_PATH)

  if (code && found.data) {
    return (
      <PageContainer>
        <PageHeader title="Mi reserva" before={<BackLink to="/">Volver al inicio</BackLink>} />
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
                showSearch()
              }}
              onAnother={showSearch}
            />
          </>
        ) : (
          <>
            <PublicBookingCard key={code} booking={found.data.booking} />
            <div>
              <Button variant="secondary" icon={Search} onClick={showSearch}>
                Ver otra reserva
              </Button>
            </div>
          </>
        )}
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        before={<BackLink to="/">Volver al inicio</BackLink>}
        title="Mi reserva"
        description="Consultá, pagá o cancelá tu reserva."
      />
      {justForgot && (
        <Alert tone="success">Listo: esta reserva ya no se puede abrir en este dispositivo.</Alert>
      )}
      {mine.data && mine.data.length > 0 && <MyBookingsList bookings={mine.data} />}
      <Card padding="lg">
        <CardHeader title="Buscar por código" />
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
