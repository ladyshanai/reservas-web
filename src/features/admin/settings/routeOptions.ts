import { OFFERING_CODES } from '../../catalog'
import type { AdminOffering } from '../types'
import type { Route, Schedule } from './types'

/** A price without a route: the one of every route without its own. */
export const ALL_ROUTES = 'Todos los recorridos'

export interface RouteOption {
  readonly value: string
  readonly label: string
}

/** The active routes, plus the one already chosen even if it was stopped. "" is none of them. */
export function routeOptions(
  routes: readonly Route[],
  noneLabel: string,
  chosenId: number | null = null,
): RouteOption[] {
  return [
    { value: '', label: noneLabel },
    ...routes
      .filter(({ id, active }) => active || id === chosenId)
      .map(({ id, name, active }) => ({
        value: String(id),
        label: active ? name : `${name} (inactivo)`,
      })),
  ]
}

/**
 * The routes a price of the service can be for: the ones offered on request for exclusive trips; for
 * the others, the rest and any that its schedules already use.
 */
export function pricedRoutes(
  { code }: AdminOffering,
  routes: readonly Route[],
  schedules: readonly Schedule[],
): Route[] {
  const active = routes.filter((route) => route.active)
  if (code === OFFERING_CODES.EXCLUSIVE) return active.filter(({ onRequest }) => onRequest)
  const scheduled = new Set(schedules.map(({ routeId }) => routeId))
  return active.filter(({ id, onRequest }) => !onRequest || scheduled.has(id))
}
