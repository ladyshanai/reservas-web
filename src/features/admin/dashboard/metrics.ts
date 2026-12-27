import { Banknote, Bus, Package, Users } from 'lucide-react'
import { OFFERING_CODES } from '../../catalog'
import type { ServiceCode } from '../../services'
import { doorToDoorLink, exclusiveTripsLink, parcelsLink } from '../links'
import type { MetricCardProps } from './MetricCard'
import { paymentsLink } from './pendingTasks'
import type { Dashboard } from './types'

/** The numbers of the home page that make sense with the services the company has on. */
export function metricsFor(
  dashboard: Dashboard,
  isVisible: (code: ServiceCode) => boolean,
): MetricCardProps[] {
  const { date, today, pending } = dashboard
  const hasDoorToDoor = isVisible(OFFERING_CODES.DOOR_TO_DOOR)
  const carriesPassengers = hasDoorToDoor || isVisible(OFFERING_CODES.EXCLUSIVE)
  const carriesParcels = isVisible(OFFERING_CODES.PARCEL)
  const todayOnly = { from: date, to: date }
  const departuresLink = () => {
    if (hasDoorToDoor) return doorToDoorLink(date, null)
    return carriesPassengers ? exclusiveTripsLink(null, todayOnly) : parcelsLink(null, todayOnly)
  }
  const metrics: (MetricCardProps | false)[] = [
    (carriesPassengers || carriesParcels) && {
      icon: Bus,
      label: 'Salidas de hoy',
      period: 'Hoy',
      value: today.departureCount,
      to: departuresLink(),
    },
    carriesPassengers && {
      icon: Users,
      label: 'Pasajeros confirmados',
      period: 'Hoy',
      value: today.confirmedPassengers,
      to: hasDoorToDoor
        ? doorToDoorLink(date, 'CONFIRMED')
        : exclusiveTripsLink('CONFIRMED', todayOnly),
    },
    carriesParcels && {
      icon: Package,
      label: 'Paquetes sin cotizar',
      period: 'Acumulado',
      value: pending.parcelsToQuote,
      to: parcelsLink('REQUESTED'),
    },
    carriesPassengers && {
      icon: Banknote,
      label: 'Pagos pendientes',
      period: 'Acumulado',
      value: pending.doorToDoorPayments + pending.exclusiveTripPayments,
      to: hasDoorToDoor ? paymentsLink(dashboard) : exclusiveTripsLink('PENDING_PAYMENT'),
    },
  ]
  return metrics.filter((metric) => metric !== false)
}
