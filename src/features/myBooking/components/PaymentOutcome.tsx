import { myBookingPath } from '../../../shared/booking/myBookingLink'
import { Alert, Button, ButtonLink, PageContainer, Spinner } from '../../../shared/ui'
import { useFreshBooking } from '../hooks/useMyBooking'
import { BookingOutcome } from './BookingOutcome'

export interface PaymentOutcomeProps {
  readonly code: string
  readonly onCheckAgain: () => void
}

/** The booking after the backend checked its payment. What was in memory from before paying does not count. */
export function PaymentOutcome({ code, onCheckAgain }: PaymentOutcomeProps) {
  const { data, error, isFetching, isFetchedAfterMount, refetch } = useFreshBooking(code)
  if (isFetchedAfterMount && data?.access === 'FULL') {
    return <BookingOutcome found={data.booking} onCheckAgain={onCheckAgain} />
  }
  if (!isFetchedAfterMount || isFetching) {
    return (
      <PageContainer>
        <Spinner label="Cargando tu reserva…" className="justify-center py-16" />
      </PageContainer>
    )
  }
  return (
    <PageContainer>
      <Alert tone="error">{error?.message ?? 'No pudimos mostrar la reserva.'}</Alert>
      <Button fullWidth onClick={() => void refetch()}>
        Probar de nuevo
      </Button>
      <ButtonLink to={myBookingPath(code)} variant="secondary" fullWidth>
        Ver mi reserva
      </ButtonLink>
    </PageContainer>
  )
}
