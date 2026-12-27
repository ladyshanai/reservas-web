import type { BookingStatus } from '../../shared/booking/bookingStatus'
import type { NewCustomer } from '../../shared/booking/types'
import type { Departure } from '../catalog'

/** A departure that carries parcels. takesParcels: false when the company closed it to new ones. */
export interface ParcelSlot extends Departure {
  readonly takesParcels: boolean
}

/** SHIPMENT: the customer sends something. PICKUP: the company collects it for the customer. */
export type ParcelType = 'SHIPMENT' | 'PICKUP'
export type ParcelSize = 'SMALL' | 'MEDIUM' | 'LARGE'

export interface Parcel {
  readonly id: number
  readonly bookingId: number
  readonly bookingCode: string
  readonly status: BookingStatus
  readonly type: ParcelType
  readonly date: string
  readonly departureTime: string
  readonly routeId: number | null
  readonly route: string | null
  readonly originAddress: string
  readonly destinationAddress: string
  readonly description: string
  readonly size: ParcelSize
  readonly cashEnvelope: boolean
  readonly declaredAmount: number | null
  readonly senderName: string
  readonly senderPhone: string
  readonly recipientName: string
  readonly recipientPhone: string
  /** Set once the company quotes. */
  readonly quotedPrice: number | null
  readonly photoIds: readonly number[]
}

/** A parcel as its customer sees it: without the internal ids of the panel. */
export type CustomerParcel = Omit<Parcel, 'id' | 'bookingId' | 'bookingCode' | 'photoIds'> & {
  readonly photoCount: number
}

export interface NewParcel {
  readonly slotId: number
  readonly type: ParcelType
  readonly originAddress: string
  readonly destinationAddress: string
  readonly description: string
  readonly size: ParcelSize
  readonly cashEnvelope: boolean
  readonly declaredAmount?: number
  readonly senderName: string
  readonly senderPhone: string
  readonly recipientName: string
  readonly recipientPhone: string
  readonly customer: NewCustomer
}
