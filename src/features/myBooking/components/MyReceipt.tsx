import {
  ReceiptButton,
  ReceiptView,
  type LoadReceiptBooking,
  type ReceiptButtonProps,
} from '../../receipts'
import { useLoadBooking } from '../hooks/useMyBooking'
import { receiptBookingOf } from '../receiptBooking'

/** Always from what the backend answers at that moment, and only if this browser may manage the booking. */
function useLoadReceipt(code: string): LoadReceiptBooking {
  const loadBooking = useLoadBooking(code)
  return async () => {
    const found = await loadBooking()
    return found.access === 'FULL' ? receiptBookingOf(found.booking) : null
  }
}

/** The receipt of a booking, in a dialog. */
export function MyReceipt({ code, variant }: Pick<ReceiptButtonProps, 'code' | 'variant'>) {
  return <ReceiptButton code={code} load={useLoadReceipt(code)} variant={variant} />
}

/** The receipt right on the page, for a booking just confirmed. */
export function InlineReceipt({ code }: { readonly code: string }) {
  return <ReceiptView code={code} load={useLoadReceipt(code)} />
}
