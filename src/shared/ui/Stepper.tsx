import { classNames } from './classNames'

export interface StepperProps {
  /** Names of the steps, in order. */
  readonly steps: readonly string[]
  /** Index of the current step (0 = first). */
  readonly current: number
}

/** Progress of a multi-step process: the current step in words, and one bar per step. */
export function Stepper({ steps, current }: StepperProps) {
  return (
    <nav aria-label={`Paso ${current + 1} de ${steps.length}`} className="flex flex-col gap-2">
      {/* The list below says the same to screen readers. */}
      <p aria-hidden className="text-sm text-ink-muted">
        Paso {current + 1} de {steps.length}:{' '}
        <span className="font-semibold text-ink">{steps[current]}</span>
      </p>
      <ol className="flex gap-1.5">
        {steps.map((step, index) => (
          <li
            key={step}
            aria-current={index === current ? 'step' : undefined}
            className={classNames(
              'h-1.5 flex-1 rounded-full',
              index <= current ? 'bg-brand' : 'bg-line',
            )}
          >
            <span className="sr-only">
              {step}
              {index < current && ' (listo)'}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  )
}
