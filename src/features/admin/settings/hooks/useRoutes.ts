import { useQuery } from '@tanstack/react-query'
import { adminKeys } from '../../hooks/useAdmin'
import { createRoute, getRoutes, updateRoute } from '../api/routesApi'
import type { Route, RouteValues } from '../types'
import { useSettingsMutation } from './useSettings'

const routesKey = [...adminKeys.all, 'routes'] as const

export function useRoutes() {
  return useQuery({
    queryKey: routesKey,
    queryFn: ({ signal }) => getRoutes(signal),
  })
}

export function useCreateRoute() {
  return useSettingsMutation(
    (route: RouteValues) => createRoute(route),
    ({ name }) => ({ title: 'Recorrido agregado', description: `Ya podés usar «${name}».` }),
  )
}

export function useUpdateRoute(route: Route) {
  return useSettingsMutation(
    (values: RouteValues & { readonly active: boolean }) => updateRoute(route.id, values),
    ({ name, active }) => {
      if (active === route.active) return { title: 'Recorrido guardado', description: name }
      return { title: active ? 'Recorrido activado' : 'Recorrido desactivado', description: name }
    },
  )
}
