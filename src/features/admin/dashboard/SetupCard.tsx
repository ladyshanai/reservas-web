import { useQuery } from '@tanstack/react-query'
import { ChevronRight, Circle, CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { apiRequest } from '../../../shared/api'
import { Card, CardHeader } from '../../../shared/ui'
import { adminKeys } from '../hooks/useAdmin'
import {
  COMPANY_PATH,
  PAYMENTS_PATH,
  RATES_PATH,
  ROUTES_PATH,
  SCHEDULES_PATH,
  SERVICES_PATH,
} from '../settings/paths'

const STEPS = [
  { key: 'brand', label: 'Elegí los colores o el logo', to: COMPANY_PATH },
  { key: 'contact', label: 'Cargá el WhatsApp o el email de contacto', to: COMPANY_PATH },
  { key: 'routes', label: 'Cargá los recorridos', to: ROUTES_PATH },
  { key: 'services', label: 'Habilitá al menos un servicio', to: SERVICES_PATH },
  { key: 'schedules', label: 'Cargá los horarios', to: SCHEDULES_PATH },
  { key: 'rates', label: 'Cargá los precios', to: RATES_PATH },
  { key: 'payments', label: 'Elegí cómo te pagan', to: PAYMENTS_PATH },
] as const

type Setup = Readonly<Record<(typeof STEPS)[number]['key'], boolean>>

/** "Primeros pasos" of a new company. Each one marks itself, and the card goes away with the last one. */
export function SetupCard() {
  const { data: setup } = useQuery({
    queryKey: [...adminKeys.all, 'setup'],
    queryFn: ({ signal }) => apiRequest<Setup>('/admin/company/setup', { signal }),
  })
  if (!setup) return null
  const done = STEPS.filter(({ key }) => setup[key]).length
  if (done === STEPS.length) return null
  return (
    <Card role="region" aria-labelledby="setup">
      <CardHeader
        titleId="setup"
        title="Primeros pasos"
        description={`Lo que hace falta para empezar a recibir reservas. ${done} de ${STEPS.length} listos.`}
      />
      <ul className="-mx-4 -mb-4 divide-y divide-line border-t border-line sm:-mx-5 sm:-mb-5">
        {STEPS.map(({ key, label, to }) => {
          const isDone = setup[key]
          const Icon = isDone ? CircleCheck : Circle
          return (
            <li key={key}>
              <Link
                to={to}
                className="focus-ring flex min-h-11 items-center gap-3 px-4 py-2 text-sm transition-colors hover:bg-surface-muted sm:px-5"
              >
                <Icon
                  aria-hidden
                  className={`size-5 shrink-0 ${isDone ? 'text-success-ink' : 'text-ink-muted'}`}
                />
                <span className={`flex-1 ${isDone ? 'text-ink-muted' : 'font-medium text-ink'}`}>
                  {label} {isDone && <span className="sr-only">(listo)</span>}
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted" />
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
