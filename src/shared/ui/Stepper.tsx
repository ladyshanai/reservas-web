import { Check } from 'lucide-react'
import { classNames } from './classNames'

export interface StepperProps {
  /** Names of the steps, in order. */
  readonly steps: readonly string[]
  /** Index of the current step (0 = first). */
  readonly current: number
}

/** Progress of a multi-step process; screen readers hear "Paso 2 de 4" and the current step. */
export function Stepper({ steps, current }: StepperProps) {
  return (
    <nav aria-label={`Paso ${current + 1} de ${steps.length}`}>
      <ol className="flex items-center gap-2">
        {steps.map((step, index) => {
          const isDone = index < current
          const isCurrent = index === current
          return (
            <li
              key={step}
              aria-current={isCurrent ? 'step' : undefined}
              className={classNames(
                'flex min-w-0 items-center gap-2',
                // On phones only the current step shows its name: it takes the room it needs.
                isCurrent ? 'flex-initial sm:flex-1' : 'flex-1',
              )}
            >
              <span
                className={classNames(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                  isDone && 'bg-brand text-on-brand',
                  isCurrent && 'bg-brand-soft text-brand ring-2 ring-brand',
                  !isDone && !isCurrent && 'bg-surface-muted text-ink-muted',
                )}
              >
                {isDone ? <Check aria-hidden className="size-4" /> : index + 1}
              </span>
              <span
                className={classNames(
                  'truncate text-sm',
                  isCurrent ? 'font-semibold text-ink' : 'text-ink-muted',
                  !isCurrent && 'max-sm:sr-only',
                )}
              >
                {step}
                {isDone && <span className="sr-only"> (listo)</span>}
              </span>
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className={classNames('h-px min-w-4 flex-1', isDone ? 'bg-brand' : 'bg-line')}
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
