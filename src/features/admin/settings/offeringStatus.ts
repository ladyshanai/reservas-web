import type { AdminOffering } from '../types'

function count(amount: number, one: string, many: string): string {
  return `${amount} ${amount === 1 ? one : many}`
}

/** What has to be finished before disabling the service, or null when nothing is. */
export function pendingText({ unfinishedBookings, owedRefunds }: AdminOffering): string | null {
  const parts = [
    unfinishedBookings > 0 && count(unfinishedBookings, 'reserva', 'reservas'),
    owedRefunds > 0 && count(owedRefunds, 'pago para devolver', 'pagos para devolver'),
  ].filter((part) => part !== false)
  return parts.length > 0 ? parts.join(' y ') : null
}

/** Cancelled bookings whose money was not given back: only a warning, the company decides. */
export function cancelledAndPaidText({ cancelledAndPaid }: AdminOffering): string {
  return cancelledAndPaid === 1
    ? 'Hay 1 reserva cancelada con el dinero sin devolver.'
    : `Hay ${cancelledAndPaid} reservas canceladas con el dinero sin devolver.`
}

/**
 * The other service that has to change first (parcels travel on the departures of door to door), as
 * a sentence; null when nothing is in the way. Same rule as the backend.
 */
export function blockingService(
  offering: AdminOffering,
  all: readonly AdminOffering[],
): string | null {
  if (offering.status === 'ENABLED') {
    const dependent = all.find(
      ({ baseOfferingId, status }) => baseOfferingId === offering.id && status !== 'DISABLED',
    )
    return dependent
      ? `Para cerrarlo, primero deshabilitá «${dependent.name}», que viaja en sus salidas.`
      : null
  }
  const base = all.find(({ id }) => id === offering.baseOfferingId)
  return offering.status === 'DISABLED' && base && base.status !== 'ENABLED'
    ? `Para habilitarlo, primero habilitá «${base.name}»: viaja en sus salidas.`
    : null
}
