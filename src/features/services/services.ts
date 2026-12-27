import { Car, Package, Users, type LucideIcon } from 'lucide-react'
import { ADMIN_PATH } from '../../shared/routing/paths'
import { OFFERING_CODES } from '../catalog/offeringCodes'

export type ServiceCode = (typeof OFFERING_CODES)[keyof typeof OFFERING_CODES]

/** A service this app knows how to sell and run: where customers book it and where the company works on it. */
export interface Service {
  readonly code: ServiceCode
  readonly icon: LucideIcon
  /** What the customer wants to do, as the home page says it. The same for every company: nothing here depends on one. */
  readonly title: string
  /** Page of the website where customers book it, and the text of the link that leads there. */
  readonly bookingPath: string
  readonly bookingLabel: string
  /** What it is, for a company that did not describe it. */
  readonly description: string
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
    icon: Users,
    title: 'Viajar puerta a puerta',
    bookingPath: '/reservar',
    bookingLabel: 'Reservar mi lugar',
    description:
      'Te buscamos en tu domicilio y te llevamos a destino. Compartís el viaje con otros pasajeros.',
    panelPath: `${ADMIN_PATH}/puerta-a-puerta`,
    panelLabel: 'Puerta a puerta',
  },
  [OFFERING_CODES.PARCEL]: {
    code: OFFERING_CODES.PARCEL,
    icon: Package,
    title: 'Enviar o retirar un paquete',
    bookingPath: '/enviar-paquete',
    bookingLabel: 'Solicitar envío',
    description: 'Enviamos o retiramos tus paquetes y encomiendas.',
    panelPath: `${ADMIN_PATH}/paquetes`,
    panelLabel: 'Paquetes',
  },
  [OFFERING_CODES.EXCLUSIVE]: {
    code: OFFERING_CODES.EXCLUSIVE,
    icon: Car,
    title: 'Contratar un viaje privado',
    bookingPath: '/viaje-exclusivo',
    bookingLabel: 'Reservar viaje privado',
    description: 'Un vehículo completo para vos y tus acompañantes.',
    panelPath: `${ADMIN_PATH}/exclusivos`,
    panelLabel: 'Exclusivos',
  },
} as const satisfies Record<ServiceCode, Service>

export const SERVICE_LIST: readonly Service[] = Object.values(SERVICES)

/** Null for offerings this app cannot book yet: they are shown without a button. */
export function serviceOf(offeringCode: string): Service | null {
  return SERVICE_LIST.find(({ code }) => code === offeringCode) ?? null
}
