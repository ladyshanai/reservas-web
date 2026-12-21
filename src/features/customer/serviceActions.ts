import { Car, DoorOpen, Package, type LucideIcon } from 'lucide-react'
import { NEW_BOOKING_PATH } from '../bookings'
import { OFFERING_CODES } from '../catalog'
import { NEW_EXCLUSIVE_TRIP_PATH } from '../exclusiveTrips'
import { NEW_PARCEL_PATH } from '../parcels'

export interface ServiceAction {
  readonly path: string
  readonly label: string
  readonly icon: LucideIcon
}

/** Screen where each kind of offering is requested, by offering code. */
const SERVICE_ACTIONS: Record<string, ServiceAction> = {
  [OFFERING_CODES.DOOR_TO_DOOR]: {
    path: NEW_BOOKING_PATH,
    label: 'Reservar viaje',
    icon: DoorOpen,
  },
  [OFFERING_CODES.PARCEL]: {
    path: NEW_PARCEL_PATH,
    label: 'Enviar o retirar un paquete',
    icon: Package,
  },
  [OFFERING_CODES.EXCLUSIVE]: {
    path: NEW_EXCLUSIVE_TRIP_PATH,
    label: 'Reservar un viaje exclusivo',
    icon: Car,
  },
}

/** Null for offerings this app cannot book yet: they are shown without a button. */
export function serviceActionFor(code: string): ServiceAction | null {
  return SERVICE_ACTIONS[code] ?? null
}
