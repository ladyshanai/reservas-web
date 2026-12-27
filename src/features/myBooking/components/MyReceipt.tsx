import { ReceiptButton } from '../../receipts'
import { useLoadBooking } from '../hooks/useMyBooking'
import { receiptBookingOf } from '../receiptBooking'

/** The receipt of a booking this browser may manage, always from what the backend answers when it opens. */
export function MyReceipt({ code }: { readonly code: string }) {
  const loadBooking = useLoadBooking(code)
  return (
    <ReceiptButton
      code={code}
      load={async () => {
        const found = await loadBooking()
        return found.access === 'FULL' ? receiptBookingOf(found.booking) : null
      }}
    />
  )
}
