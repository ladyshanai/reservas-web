import { Banknote, Car, Clock, Package, Tag, Undo2, type LucideIcon } from 'lucide-react'
import { addDays, formatShortDate, parseIsoDate, toIsoDate } from '../../../shared/format/dates'
import { doorToDoorLink, exclusiveTripsLink, parcelsLink } from '../links'
import { ratesLink } from '../settings/paths'
import type { Dashboard, DashboardPending } from './types'

/** Something that waits for the company, and where to solve it. */
export interface PendingTask {
  readonly key: string
  readonly icon: LucideIcon
  readonly title: string
  readonly description: string
  readonly to: string
}

const LATE_PAYMENT = 'El dinero llegó cuando la reserva ya no estaba vigente.'

function count(amount: number, one: string, many: string): string {
  return `${amount} ${amount === 1 ? one : many}`
}

/** Only what the backend counted, the most urgent first. */
export function pendingTasks({ date, pending }: Dashboard): PendingTask[] {
  const yesterday = toIsoDate(addDays(parseIsoDate(date), -1))
  const tasks: (PendingTask | false)[] = [
    pending.doorToDoorRefunds > 0 && {
      key: 'door-to-door-refunds',
      icon: Undo2,
      title: count(pending.doorToDoorRefunds, 'pago para devolver', 'pagos para devolver'),
      description: doorToDoorRefundsHint(pending),
      to: doorToDoorLink(pending.firstDoorToDoorRefundDate ?? date, null),
    },
    pending.exclusiveTripRefunds > 0 && {
      key: 'trip-refunds',
      icon: Undo2,
      title: count(
        pending.exclusiveTripRefunds,
        'pago de viaje exclusivo para devolver',
        'pagos de viajes exclusivos para devolver',
      ),
      description: LATE_PAYMENT,
      to: exclusiveTripsLink(null),
    },
    pending.parcelsToQuote > 0 && {
      key: 'parcels-to-quote',
      icon: Package,
      title: count(pending.parcelsToQuote, 'paquete sin cotizar', 'paquetes sin cotizar'),
      description: 'El cliente está esperando el precio.',
      to: parcelsLink('REQUESTED'),
    },
    ...pending.offeringsWithoutRate.map(({ id, name }) => ({
      key: `rate-${id}`,
      icon: Tag,
      title: `${name}: falta un precio vigente`,
      description: 'Cargalo en Tarifas.',
      to: ratesLink(id),
    })),
    pending.lateParcelPickups > 0 && {
      key: 'late-pickups',
      icon: Clock,
      title: count(
        pending.lateParcelPickups,
        'paquete sin marcar como retirado',
        'paquetes sin marcar como retirados',
      ),
      description: 'La fecha de su salida ya pasó.',
      to: parcelsLink('CONFIRMED', { to: yesterday }),
    },
    pending.lateParcelDeliveries > 0 && {
      key: 'late-deliveries',
      icon: Clock,
      title: count(
        pending.lateParcelDeliveries,
        'paquete sin marcar como entregado',
        'paquetes sin marcar como entregados',
      ),
      description: 'La fecha de su salida ya pasó.',
      to: parcelsLink('PICKED_UP', { to: yesterday }),
    },
    pending.unfinishedTrips > 0 && {
      key: 'unfinished-trips',
      icon: Car,
      title: count(
        pending.unfinishedTrips,
        'viaje exclusivo sin marcar como completado',
        'viajes exclusivos sin marcar como completados',
      ),
      description: 'Su fecha ya pasó.',
      to: exclusiveTripsLink('CONFIRMED', { to: yesterday }),
    },
    pending.tripsToReview > 0 && {
      key: 'trips-to-review',
      icon: Car,
      title: count(
        pending.tripsToReview,
        'pedido de viaje exclusivo sin responder',
        'pedidos de viaje exclusivo sin responder',
      ),
      description: 'Son de cuando los viajes se cotizaban.',
      to: exclusiveTripsLink('REQUESTED'),
    },
    pending.doorToDoorPayments > 0 && {
      key: 'door-to-door-payments',
      icon: Banknote,
      title: count(
        pending.doorToDoorPayments,
        'reserva con pago pendiente',
        'reservas con pago pendiente',
      ),
      description: doorToDoorPaymentsHint(pending),
      to: doorToDoorPaymentsLink(date, pending),
    },
    pending.exclusiveTripPayments > 0 && {
      key: 'trip-payments',
      icon: Banknote,
      title: count(
        pending.exclusiveTripPayments,
        'viaje exclusivo con pago pendiente',
        'viajes exclusivos con pago pendiente',
      ),
      description: 'Si no se paga a tiempo, el día se libera.',
      to: exclusiveTripsLink('PENDING_PAYMENT'),
    },
  ]
  return tasks.filter((task) => task !== false)
}

function doorToDoorRefundsHint({ firstDoorToDoorRefundDate: first }: DashboardPending): string {
  return first
    ? `Puerta a puerta, el primero del ${formatShortDate(first)}. ${LATE_PAYMENT}`
    : LATE_PAYMENT
}

function doorToDoorPaymentsHint({ firstDoorToDoorPaymentDate: first }: DashboardPending): string {
  const release = 'Si no se paga a tiempo, los lugares se liberan.'
  return first ? `Puerta a puerta, la primera del ${formatShortDate(first)}. ${release}` : release
}

/** The page shows one day: the nearest one with a payment pending. */
function doorToDoorPaymentsLink(date: string, pending: DashboardPending): string {
  return doorToDoorLink(pending.firstDoorToDoorPaymentDate ?? date, 'PENDING_PAYMENT')
}

/** Where the "Pagos pendientes" number leads: the service that has them. */
export function paymentsLink({ date, pending }: Dashboard): string {
  return pending.doorToDoorPayments === 0 && pending.exclusiveTripPayments > 0
    ? exclusiveTripsLink('PENDING_PAYMENT')
    : doorToDoorPaymentsLink(date, pending)
}
