import { formatWeekdayDate } from '../../../shared/format/dates'
import { useNow } from '../../../shared/hooks/useNow'
import { useToday } from '../../../shared/hooks/useToday'
import { classNames } from '../../../shared/ui/classNames'
import { Alert, Button, Card, CardHeader, PageHeader, Skeleton, Spinner } from '../../../shared/ui'
import { useCurrentUser, useIsAdmin } from '../../auth'
import type { ServiceCode } from '../../services'
import { useServiceVisibility } from '../hooks/useAdminOfferings'
import { NoServices } from '../settings/components/NoServices'
import { MetricCard } from './MetricCard'
import { metricsFor } from './metrics'
import { pendingTasks } from './pendingTasks'
import { PendingTaskList } from './PendingTaskList'
import { SetupCard } from './SetupCard'
import { TodayDepartures } from './TodayDepartures'
import type { Dashboard } from './types'
import { useDashboard } from './useDashboard'

/** Home of the panel: what happens today and what is waiting for the company. */
export function DashboardPage() {
  const { data: user } = useCurrentUser()
  const isAdmin = useIsAdmin()
  const today = useToday()
  const { data, error, isFetching, refetch } = useDashboard()
  const isVisible = useServiceVisibility()

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        isCompact
        title={user ? `Hola, ${user.name}` : 'Hola'}
        description={
          <>
            <span className="block font-medium text-ink first-letter:uppercase">
              {formatWeekdayDate(data?.date ?? today)}
            </span>
            Este es el resumen de tu operación de hoy.
          </>
        }
      />
      {isAdmin && <SetupCard />}
      {error && (
        <Alert tone="error" title="No se pudo cargar el resumen.">
          <div className="flex flex-col items-start gap-3">
            <span>{error.message}</span>
            <Button variant="secondary" isLoading={isFetching} onClick={() => void refetch()}>
              Reintentar
            </Button>
          </div>
        </Alert>
      )}
      {data && isVisible ? (
        <DashboardContent dashboard={data} isVisible={isVisible} />
      ) : (
        !error && <DashboardPlaceholder />
      )}
    </div>
  )
}

function DashboardContent({
  dashboard,
  isVisible,
}: {
  readonly dashboard: Dashboard
  readonly isVisible: (code: ServiceCode) => boolean
}) {
  const { date, today } = dashboard
  const isAdmin = useIsAdmin()
  const now = useNow()
  const metrics = metricsFor(dashboard, isVisible)
  if (metrics.length === 0) return <NoServices />
  return (
    <>
      <ul
        aria-label="Indicadores"
        className={classNames(
          'grid grid-cols-2 gap-3 lg:gap-4',
          metrics.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
        )}
      >
        {metrics.map((metric) => (
          <li key={metric.label}>
            <MetricCard {...metric} />
          </li>
        ))}
      </ul>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card role="region" aria-labelledby="today-departures">
          <CardHeader titleId="today-departures" title="Salidas de hoy" />
          <TodayDepartures
            date={date}
            departures={today.departures}
            trips={today.exclusiveTrips}
            emptyHint={nextDeparturesHint(isVisible)}
          />
        </Card>
        <Card role="region" aria-labelledby="pending-tasks">
          <CardHeader titleId="pending-tasks" title="Requieren tu atención" />
          <PendingTaskList tasks={pendingTasks(dashboard, now, isAdmin)} />
        </Card>
      </div>
    </>
  )
}

/** Where to look for the next ones, with the services the company has on. */
function nextDeparturesHint(isVisible: (code: ServiceCode) => boolean): string {
  if (isVisible('DOOR_TO_DOOR')) return 'Las próximas están en el calendario de Puerta a puerta.'
  if (isVisible('EXCLUSIVE')) return 'Los próximos viajes están en Exclusivos.'
  return 'Las próximas están en Paquetes, en «Salidas del día».'
}

function DashboardPlaceholder() {
  return (
    <>
      <div className="sr-only">
        <Spinner label="Cargando resumen…" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {['a', 'b', 'c', 'd'].map((key) => (
          <Skeleton key={key} className="h-32 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-56 rounded-xl" />
    </>
  )
}
