import type { ReactNode } from 'react'
import { Card } from '../../../../shared/ui'
import { classNames } from '../../../../shared/ui/classNames'

export interface SettingsColumnsProps {
  readonly list: ReactNode
  /** Left out when there is nothing to add here. */
  readonly form?: ReactNode
  /** The form before the list (at the left, and on top on phones), when loading is the main task. */
  readonly isFormFirst?: boolean
}

/** What is loaded in one column and the form to add more in the other; one under the other below lg. */
export function SettingsColumns({ list, form, isFormFirst = false }: SettingsColumnsProps) {
  const formCard = form && <Card className="lg:sticky lg:top-18">{form}</Card>
  return (
    <div
      className={classNames(
        'grid items-start gap-4',
        isFormFirst
          ? 'lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[26rem_minmax(0,1fr)]'
          : 'lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]',
      )}
    >
      {isFormFirst && formCard}
      <Card className="@container min-w-0">{list}</Card>
      {!isFormFirst && formCard}
    </div>
  )
}
