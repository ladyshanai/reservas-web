import { CalendarOff } from 'lucide-react'
import { useToday } from '../../../../shared/hooks/useToday'
import { Alert, CardHeader, EmptyState, Spinner } from '../../../../shared/ui'
import { useBlockedPeriods } from '../hooks/useSettings'
import { BlockedPeriodItem } from './BlockedPeriodItem'
import { NewBlockedPeriodForm } from './NewBlockedPeriodForm'
import { SettingsColumns } from './SettingsColumns'

export function BlockedPeriodsTab() {
  const today = useToday()
  const periods = useBlockedPeriods()
  return (
    <SettingsColumns
      isFormFirst
      form={<NewBlockedPeriodForm />}
      list={
        <>
          <CardHeader
            title="Días bloqueados"
            description="Los que están en curso y los próximos."
          />
          {periods.isPending && <Spinner label="Cargando bloqueos…" />}
          {periods.isError && <Alert tone="error">{periods.error.message}</Alert>}
          {periods.data?.length === 0 && (
            <EmptyState
              isCompact
              icon={CalendarOff}
              title="No hay días bloqueados"
              description="Los que cargues van a aparecer acá."
            />
          )}
          {periods.data && periods.data.length > 0 && (
            <ul className="flex flex-col divide-y divide-line">
              {periods.data.map((period) => (
                <BlockedPeriodItem key={period.id} period={period} today={today} />
              ))}
            </ul>
          )}
        </>
      }
    />
  )
}
