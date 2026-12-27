import { formatLongDate } from '../format/dates'
import { Alert, OptionCardGroup, type CardOption } from '../ui'
import { DayStep, type DayStepProps } from './DayStep'

export interface DepartureStepProps extends Pick<
  DayStepProps,
  'source' | 'date' | 'onDateChange' | 'loadError' | 'error'
> {
  /** About the departures of a chosen day, e.g. that the price is per seat. */
  readonly description: string
  /** Departures of the chosen day, also the ones that cannot be chosen; undefined while they load. */
  readonly options: readonly CardOption[] | undefined
  /** Why none can be chosen, when there is a reason to give. */
  readonly notice?: string
  readonly chosenId: number | null
  readonly onChoose: (slotId: number) => void
}

/** First step of a service with fixed departures. */
export function DepartureStep({
  description,
  options,
  notice,
  chosenId,
  onChoose,
  ...day
}: DepartureStepProps) {
  return (
    <DayStep
      {...day}
      label="Salidas"
      title={day.date ? `Salidas del ${formatLongDate(day.date)}` : 'Salidas'}
      description={day.date ? description : 'Elegí un día para ver sus salidas.'}
      isLoading={!options}
    >
      <div className="flex flex-col gap-3">
        {options && options.length > 0 && (
          <OptionCardGroup
            name="departure"
            legend="Elegí una salida"
            isLegendHidden
            options={options}
            selected={chosenId === null ? null : String(chosenId)}
            onChange={({ target }) => onChoose(Number(target.value))}
            error={notice ? undefined : day.error}
          />
        )}
        {notice && <Alert tone="info">{notice}</Alert>}
      </div>
    </DayStep>
  )
}
