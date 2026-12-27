import { PARCEL_SIZE_LABELS } from '../parcels'
import type { ReceiptBooking } from '../receipts'
import type { CustomerBooking } from './types'

/** What the receipt of each service takes from the booking. Private data stays out here. */
export function receiptBookingOf(found: CustomerBooking): ReceiptBooking {
  const { booking, parcel, exclusiveTrip } = found
  const common = {
    code: booking.code,
    status: booking.status,
    service: booking.offeringName,
    customerName: booking.customer.name,
    date: booking.date,
    price: booking.appliedPrice,
    payment: found.paymentStatus,
  }
  if (parcel) {
    return {
      ...common,
      time: parcel.departureTime,
      route: parcel.route,
      quantity: { label: 'Tamaño', value: PARCEL_SIZE_LABELS[parcel.size] },
      payment: found.paymentStatus ?? 'COMPANY',
    }
  }
  if (exclusiveTrip) {
    return {
      ...common,
      time: exclusiveTrip.agreedTime ?? exclusiveTrip.requestedTime,
      route: exclusiveTrip.route,
      quantity: { label: 'Pasajeros', value: String(exclusiveTrip.passengers) },
    }
  }
  return {
    ...common,
    time: booking.departureTime,
    route: booking.route,
    quantity: { label: 'Lugares', value: String(booking.seats) },
  }
}
