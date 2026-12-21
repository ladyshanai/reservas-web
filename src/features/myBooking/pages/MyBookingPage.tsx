import { useState } from 'react'
import { Search } from 'lucide-react'
import { useLocation } from 'react-router'
import { readAccess } from '../../../shared/booking/confirmation'
import type { BookingAccess } from '../../../shared/booking/types'
import { BackLink, Button, Card, CardHeader, PageContainer, PageHeader } from '../../../shared/ui'
import { BookingDetails } from '../components/BookingDetails'
import { LookupForm } from '../components/LookupForm'
import { useMyBooking } from '../hooks/useMyBooking'

/** Look up a booking with its code and phone, and act on it (cancel, accept or reject a quote). */
export function MyBookingPage() {
  const location = useLocation()
  // Coming from the confirmation screen the booking opens right away.
  const [access, setAccess] = useState<BookingAccess | null>(() => readAccess(location.state))
  const found = useMyBooking(access)

  const lookUp = (next: BookingAccess) => {
    // Same code and phone as the failed attempt: the query key does not change, so ask again.
    if (access && access.code === next.code && access.phone === next.phone) {
      void found.refetch()
    }
    setAccess(next)
  }

  if (access && found.data) {
    // Actions use the code as the backend wrote it.
    const current = { code: found.data.booking.code, phone: access.phone }
    return (
      <PageContainer>
        <PageHeader title="Mi reserva" before={<BackLink to="/">Volver al inicio</BackLink>} />
        <BookingDetails found={found.data} access={current} />
        <div>
          <Button variant="secondary" icon={Search} onClick={() => setAccess(null)}>
            Consultar otra reserva
          </Button>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        before={<BackLink to="/">Volver al inicio</BackLink>}
        title="Mi reserva"
        description="Consultá, pagá o cancelá tu reserva con el código y el teléfono que dejaste."
      />
      <Card padding="lg">
        <CardHeader title="Buscar mi reserva" />
        <LookupForm
          initial={access}
          onSubmit={lookUp}
          isLoading={found.isFetching}
          error={found.error}
        />
      </Card>
    </PageContainer>
  )
}
