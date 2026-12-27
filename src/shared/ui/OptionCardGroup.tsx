import type { LucideIcon } from 'lucide-react'
import { useId, type InputHTMLAttributes, type Ref } from 'react'
import { classNames } from './classNames'
import { FieldMessages } from './FieldMessages'

export interface CardOption {
  readonly value: string
  readonly label: string
  /** What the option means, under its name. */
  readonly description?: string
  /** Short data at the end, e.g. a price. */
  readonly detail?: string
  readonly icon?: LucideIcon
  /** Shown but it cannot be chosen; the description should say why. */
  readonly isDisabled?: boolean
}

export interface OptionCardGroupProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'id' | 'value'
> {
  readonly legend: string
  readonly options: readonly CardOption[]
  /** Side by side from the width where they fit; one below the other otherwise. */
  readonly columns?: 1 | 2 | 3
  readonly error?: string
  readonly ref?: Ref<HTMLInputElement>
}

const COLUMN_CLASSES: Record<1 | 2 | 3, string> = {
  1: '',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
}

/**
 * One choice among a few that need more than a name (size, route, way to pay). They are radio buttons, so arrows and
 * react-hook-form work as with RadioGroupField, which is still the one for plain names.
 */
export function OptionCardGroup({
  legend,
  options,
  columns = 1,
  error,
  ref,
  ...rest
}: OptionCardGroupProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-1.5"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className="mb-1.5 text-sm font-medium text-ink">{legend}</legend>
      <div className={classNames('grid gap-2.5', COLUMN_CLASSES[columns])}>
        {options.map(({ value, label, description, detail, icon: Icon, isDisabled }, index) => {
          const textId = `${id}-${index}`
          return (
            <label
              key={value}
              className={classNames(
                'flex min-h-14 items-center gap-3 rounded-lg border border-line-strong bg-surface px-3.5 py-3 shadow-xs transition-colors',
                'has-checked:border-brand has-checked:bg-brand-soft has-checked:ring-1 has-checked:ring-brand',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand',
                isDisabled
                  ? 'cursor-not-allowed bg-canvas'
                  : 'cursor-pointer hover:border-ink-muted',
              )}
            >
              <input
                type="radio"
                value={value}
                ref={ref}
                className="size-5 shrink-0 accent-brand outline-none"
                {...rest}
                disabled={isDisabled || rest.disabled}
                aria-labelledby={`${textId}-label`}
                aria-describedby={
                  description || detail ? `${textId}-description ${textId}-detail` : undefined
                }
              />
              {Icon && <Icon aria-hidden className="size-6 shrink-0 text-ink-muted" />}
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  id={`${textId}-label`}
                  className={classNames(
                    'font-semibold',
                    isDisabled ? 'text-ink-muted' : 'text-ink',
                  )}
                >
                  {label}
                </span>
                <span id={`${textId}-description`} className="text-sm text-ink-muted">
                  {description}
                </span>
              </span>
              <span id={`${textId}-detail`} className="shrink-0 font-semibold text-ink">
                {detail}
              </span>
            </label>
          )
        })}
      </div>
      <FieldMessages hintId={`${id}-hint`} errorId={errorId} error={error} />
    </fieldset>
  )
}
