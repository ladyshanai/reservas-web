import { Banknote, Bus, Package, Users } from 'lucide-react'
import { formatWeekdayDate } from '../../../shared/format/dates'
import { useToday } from '../../../shared/hooks/useToday'
import { Alert, Button, Card, CardHeader, PageHeader, Skeleton, Spinner } from '../../../shared/ui'
import { useCurrentUser } from '../../auth'
import { doorToDoorLink, parcelsLink } from '../links'
import { MetricCard } from './MetricCard'
import { paymentsLink, pendingTasks } from './pendingTasks'
import { PendingTaskList } from './PendingTaskList'
import { TodayDepartures } from './TodayDepartures'
import type { Dashboard } from './types'
import { useDashboard } from './useDashboard'

/** Home of the panel: what happens today and what is waiting for the company. */
export function DashboardPage() {
  const { data: user } = useCurrentUser()
  const today = useToday()
  const { data, error, isFetching, refetch } = useDashboard()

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
      {data ? <DashboardContent dashboard={data} /> : !error && <DashboardPlaceholder />}
    </div>
  )
}

function DashboardContent({ dashboard }: { readonly dashboard: Dashboard }) {
  const { date, today, pending } = dashboard
  return (
    <>
      <ul aria-label="Indicadores" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <li>
          <MetricCard
            icon={Bus}
            label="Salidas de hoy"
            period="Hoy"
            value={today.departureCount}
            to={doorToDoorLink(date, null)}
          />
        </li>
        <li>
          <MetricCard
            icon={Users}
            label="Pasajeros confirmados"
            period="Hoy"
            value={today.confirmedPassengers}
            to={doorToDoorLink(date, 'CONFIRMED')}
          />
        </li>
        <li>
          <MetricCard
            icon={Package}
            label="Paquetes sin cotizar"
            period="Acumulado"
            value={pending.parcelsToQuote}
            to={parcelsLink('REQUESTED')}
          />
        </li>
        <li>
          <MetricCard
            icon={Banknote}
            label="Pagos pendientes"
            period="Acumulado"
            value={pending.doorToDoorPayments + pending.exclusiveTripPayments}
            to={paymentsLink(dashboard)}
          />
        </li>
      </ul>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card role="region" aria-labelledby="today-departures">
          <CardHeader titleId="today-departures" title="Salidas de hoy" />
          <TodayDepartures date={date} departures={today.departures} trips={today.exclusiveTrips} />
        </Card>
        <Card role="region" aria-labelledby="pending-tasks">
          <CardHeader titleId="pending-tasks" title="Requieren tu atención" />
          <PendingTaskList tasks={pendingTasks(dashboard)} />
        </Card>
      </div>
    </>
  )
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
