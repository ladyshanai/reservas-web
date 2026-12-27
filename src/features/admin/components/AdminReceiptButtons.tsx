import { useQueryClient } from '@tanstack/react-query'
import type { BookingStatus } from '../../../shared/booking/bookingStatus'
import { hasReceipt, ReceiptButton, type LoadReceiptBooking } from '../../receipts'
import { getAdminExclusiveTrip, getAdminParcel, getDoorToDoorBookings } from '../api/adminApi'
import { adminKeys } from '../hooks/useAdmin'
import { doorToDoorReceipt, exclusiveTripReceipt, parcelReceipt } from '../receiptBooking'
import type { AdminExclusiveTrip, AdminParcel, DoorToDoorBooking } from '../types'

interface AdminReceiptButtonProps {
  readonly code: string
  readonly status: BookingStatus
  readonly customerPhone: string
  readonly load: LoadReceiptBooking
}

/**
 * The receipt of the customer, in the panel. It asks the backend apart from the list, which only catches up
 * when the dialog closes: if the booking left the list before, the dialog would vanish without a word.
 */
function AdminReceiptButton({ status, ...receipt }: AdminReceiptButtonProps) {
  const queryClient = useQueryClient()
  if (!hasReceipt(status)) return null
  return (
    <ReceiptButton
      {...receipt}
      variant="ghost"
      size="sm"
      onClose={() => void queryClient.invalidateQueries({ queryKey: adminKeys.all })}
    />
  )
}

export function DoorToDoorReceiptButton({ booking }: { readonly booking: DoorToDoorBooking }) {
  return (
    <AdminReceiptButton
      code={booking.bookingCode}
      status={booking.status}
      customerPhone={booking.customer.phone}
      load={async () => {
        const day = await getDoorToDoorBookings(booking.date)
        const current = day.find(({ bookingId }) => bookingId === booking.bookingId)
        return current ? doorToDoorReceipt(current) : null
      }}
    />
  )
}

export function ExclusiveTripReceiptButton({ item }: { readonly item: AdminExclusiveTrip }) {
  const { trip, customer } = item
  return (
    <AdminReceiptButton
      code={trip.bookingCode}
      status={trip.status}
      customerPhone={customer.phone}
      load={async () => exclusiveTripReceipt(await getAdminExclusiveTrip(trip.id))}
    />
  )
}

export function ParcelReceiptButton({ item }: { readonly item: AdminParcel }) {
  const { parcel, customer } = item
  return (
    <AdminReceiptButton
      code={parcel.bookingCode}
      status={parcel.status}
      customerPhone={customer.phone}
      load={async () => parcelReceipt(await getAdminParcel(parcel.id))}
    />
  )
}
