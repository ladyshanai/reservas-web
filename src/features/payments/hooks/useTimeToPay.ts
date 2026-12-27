import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { MY_BOOKING_KEY } from '../../../shared/booking/myBookingKey'
import type { BookingSummary } from '../../../shared/booking/types'
import { timeToPay, type TimeToPay } from '../paymentTime'

const CHECK_MS = 1_000

/** How the time to pay a booking is going. When it ends, the backend is asked what happened with the booking. */
export function useTimeToPay({
  status,
  paymentDueAt,
}: Pick<BookingSummary, 'status' | 'paymentDueAt'>): TimeToPay {
  const queryClient = useQueryClient()
  const [time, setTime] = useState(() => timeToPay({ status, paymentDueAt }))

  useEffect(() => {
    if (status !== 'PENDING_PAYMENT') return
    // The clock is read every time: a phone that slept finds out as soon as it wakes up.
    const timer = window.setInterval(() => {
      const current = timeToPay({ status, paymentDueAt })
      setTime(current)
      if (current === 'OVER') {
        window.clearInterval(timer)
        void queryClient.invalidateQueries({ queryKey: MY_BOOKING_KEY })
      }
    }, CHECK_MS)
    return () => window.clearInterval(timer)
  }, [status, paymentDueAt, queryClient])

  return time
}
