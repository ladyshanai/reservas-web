import { classNames } from './classNames'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-on-brand shadow-xs hover:bg-brand-hover active:bg-brand-active',
  secondary:
    'border border-line-strong bg-surface text-ink shadow-xs hover:bg-surface-muted active:bg-line',
  ghost: 'text-brand hover:bg-brand-soft active:bg-brand-muted',
  danger: 'bg-danger text-white shadow-xs hover:bg-danger-hover',
  'danger-ghost': 'text-danger-ink hover:bg-danger-soft',
}

/** Every size keeps the 44 px touch target. */
const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-11 gap-1.5 px-3 text-sm',
  md: 'min-h-11 gap-2 px-4 text-sm',
  lg: 'min-h-12 gap-2 px-5 text-base',
}

export interface ButtonStyle {
  readonly variant?: ButtonVariant
  readonly size?: ButtonSize
  readonly fullWidth?: boolean
}

/** Classes of a button, also for links that look like one (ButtonLink). */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
}: ButtonStyle) {
  return classNames(
    'focus-ring inline-flex items-center justify-center rounded-lg font-semibold transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-50',
    fullWidth ? 'w-full' : 'w-full sm:w-auto',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
  )
}
