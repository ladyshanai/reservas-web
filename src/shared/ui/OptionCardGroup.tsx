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
  /** Under the detail, e.g. how many seats are left. */
  readonly note?: string
  readonly icon?: LucideIcon
  /** Shown but it cannot be chosen; the description should say why. */
  readonly isDisabled?: boolean
}

export interface OptionCardGroupProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'id' | 'value'
> {
  readonly legend: string
  /** When a visible title already says the same: only screen readers get the legend. */
  readonly isLegendHidden?: boolean
  readonly options: readonly CardOption[]
  /** Side by side from the width where they fit; one below the other otherwise. */
  readonly columns?: 1 | 2 | 3
  /** The chosen one, when it is not a form that keeps it; null for none. */
  readonly selected?: string | null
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
  isLegendHidden = false,
  options,
  columns = 1,
  selected,
  error,
  ref,
  ...rest
}: OptionCardGroupProps) {
  const id = useId()
  const errorId = `${id}-error`
  // The chosen card is tinted with the color of the company: dark text there, whatever that color is.
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-1.5"
      aria-describedby={error ? errorId : undefined}
    >
      <legend className={isLegendHidden ? 'sr-only' : 'mb-1.5 text-sm font-medium text-ink'}>
        {legend}
      </legend>
      <div className={classNames('grid gap-2.5', COLUMN_CLASSES[columns])}>
        {options.map(
          ({ value, label, description, detail, note, icon: Icon, isDisabled }, index) => {
            const textId = `${id}-${index}`
            return (
              <label
                key={value}
                className={classNames(
                  'group flex min-h-14 items-center gap-3 rounded-lg border border-line-strong bg-surface px-3.5 py-3 shadow-xs transition-colors',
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
                  checked={selected === undefined ? undefined : selected === value}
                  disabled={isDisabled || rest.disabled}
                  aria-labelledby={`${textId}-label`}
                  aria-describedby={
                    description || detail || note
                      ? `${textId}-description ${textId}-detail`
                      : undefined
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
                  <span
                    id={`${textId}-description`}
                    className="text-sm text-ink-muted group-has-checked:text-ink"
                  >
                    {description}
                  </span>
                </span>
                <span id={`${textId}-detail`} className="flex shrink-0 flex-col items-end">
                  <span
                    className={classNames(
                      'font-semibold',
                      isDisabled ? 'text-ink-muted' : 'text-ink',
                    )}
                  >
                    {detail}
                  </span>{' '}
                  <span className="text-sm text-ink-muted group-has-checked:text-ink">{note}</span>
                </span>
              </label>
            )
          },
        )}
      </div>
      <FieldMessages hintId={`${id}-hint`} errorId={errorId} error={error} />
    </fieldset>
  )
}
