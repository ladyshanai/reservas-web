import { Car, DoorOpen, Package, type LucideIcon } from 'lucide-react'
import { ADMIN_PATH } from '../../shared/routing/paths'
import { OFFERING_CODES } from '../catalog/offeringCodes'

export type ServiceCode = (typeof OFFERING_CODES)[keyof typeof OFFERING_CODES]

/** A service this app knows how to sell and run: where customers book it and where the company works on it. */
export interface Service {
  readonly code: ServiceCode
  readonly icon: LucideIcon
  /** Page of the website where customers book it, and the text of the button that leads there. */
  readonly bookingPath: string
  readonly bookingLabel: string
  /** Section of the panel, and its name in the menu. */
  readonly panelPath: string
  readonly panelLabel: string
}

/**
 * Every service, in the order of the panel. Routes, menus and pages come from here; which ones a
 * company has, and in what state, comes from the API.
 */
export const SERVICES = {
  [OFFERING_CODES.DOOR_TO_DOOR]: {
    code: OFFERING_CODES.DOOR_TO_DOOR,
    icon: DoorOpen,
    bookingPath: '/reservar',
    bookingLabel: 'Reservar viaje',
    panelPath: `${ADMIN_PATH}/puerta-a-puerta`,
    panelLabel: 'Puerta a puerta',
  },
  [OFFERING_CODES.PARCEL]: {
    code: OFFERING_CODES.PARCEL,
    icon: Package,
    bookingPath: '/enviar-paquete',
    bookingLabel: 'Enviar o retirar un paquete',
    panelPath: `${ADMIN_PATH}/paquetes`,
    panelLabel: 'Paquetes',
  },
  [OFFERING_CODES.EXCLUSIVE]: {
    code: OFFERING_CODES.EXCLUSIVE,
    icon: Car,
    bookingPath: '/viaje-exclusivo',
    bookingLabel: 'Reservar un viaje exclusivo',
    panelPath: `${ADMIN_PATH}/exclusivos`,
    panelLabel: 'Exclusivos',
  },
} as const satisfies Record<ServiceCode, Service>

export const SERVICE_LIST: readonly Service[] = Object.values(SERVICES)

/** Null for offerings this app cannot book yet: they are shown without a button. */
export function serviceOf(offeringCode: string): Service | null {
  return SERVICE_LIST.find(({ code }) => code === offeringCode) ?? null
}
