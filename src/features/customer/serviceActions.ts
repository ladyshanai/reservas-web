import { NEW_BOOKING_PATH } from '../bookings'
import { NEW_EXCLUSIVE_TRIP_PATH } from '../exclusiveTrips'
import { NEW_PARCEL_PATH } from '../parcels'

export interface ServiceAction {
  readonly path: string
  readonly label: string
}

/** Screen where each kind of offering is requested, by offering code. */
const SERVICE_ACTIONS: Record<string, ServiceAction> = {
  DOOR_TO_DOOR: { path: NEW_BOOKING_PATH, label: 'Reservar viaje' },
  PARCEL: { path: NEW_PARCEL_PATH, label: 'Enviar o retirar un paquete' },
  EXCLUSIVE: { path: NEW_EXCLUSIVE_TRIP_PATH, label: 'Pedir un viaje exclusivo' },
}

/** Null for offerings this app cannot book yet: they are shown without a button. */
export function serviceActionFor(code: string): ServiceAction | null {
  return SERVICE_ACTIONS[code] ?? null
}
