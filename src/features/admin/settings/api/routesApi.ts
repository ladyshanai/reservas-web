import { apiRequest } from '../../../../shared/api'
import type { Route, RouteValues } from '../types'

const ROUTES = '/admin/routes'

/** Every route of the company, by name, the inactive ones included. */
export function getRoutes(signal?: AbortSignal): Promise<Route[]> {
  return apiRequest<Route[]>(ROUTES, { signal })
}

export function createRoute(route: RouteValues): Promise<Route> {
  return apiRequest<Route>(ROUTES, { method: 'POST', body: route })
}

/** Replaces the whole route. */
export function updateRoute(
  routeId: number,
  route: RouteValues & { readonly active: boolean },
): Promise<Route> {
  return apiRequest<Route>(`${ROUTES}/${routeId}`, { method: 'PUT', body: route })
}
