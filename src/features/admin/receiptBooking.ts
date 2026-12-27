import { PARCEL_SIZE_LABELS } from '../parcels'
import type { ReceiptBooking } from '../receipts'
import type { AdminExclusiveTrip, AdminParcel, DoorToDoorBooking } from './types'

/**
 * What the receipt of each service takes from what the panel knows: the same the customer sees in theirs.
 * The panel has private data (addresses, flight, contents, phones): it stays out here.
 */
export function doorToDoorReceipt(booking: DoorToDoorBooking): ReceiptBooking {
  return {
    code: booking.bookingCode,
    status: booking.status,
    service: booking.offeringName,
    customerName: booking.customer.name,
    date: booking.date,
    time: booking.departureTime,
    route: booking.route,
    quantity: { label: 'Lugares', value: String(booking.seats) },
    price: booking.appliedPrice,
    payment: booking.payment?.status ?? null,
  }
}

export function exclusiveTripReceipt({
  customer,
  offeringName,
  trip,
  payment,
}: AdminExclusiveTrip): ReceiptBooking {
  return {
    code: trip.bookingCode,
    status: trip.status,
    service: offeringName,
    customerName: customer.name,
    date: trip.date,
    time: trip.agreedTime ?? trip.requestedTime,
    route: trip.route,
    quantity: { label: 'Pasajeros', value: String(trip.passengers) },
    price: trip.quotedPrice,
    payment: payment?.status ?? null,
  }
}

export function parcelReceipt({ customer, offeringName, parcel }: AdminParcel): ReceiptBooking {
  return {
    code: parcel.bookingCode,
    status: parcel.status,
    service: offeringName,
    customerName: customer.name,
    date: parcel.date,
    time: parcel.departureTime,
    route: parcel.route,
    quantity: { label: 'Tamaño', value: PARCEL_SIZE_LABELS[parcel.size] },
    price: parcel.quotedPrice,
    payment: 'COMPANY',
  }
}
