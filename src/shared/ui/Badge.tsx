import type { ReactNode } from 'react'
import { classNames } from './classNames'

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger'

export interface BadgeProps {
  readonly tone?: BadgeTone
  readonly children: ReactNode
}

const TONE_CLASSES: Record<BadgeTone, { readonly badge: string; readonly dot: string }> = {
  neutral: { badge: 'border-line bg-surface-muted text-ink', dot: 'bg-ink-muted' },
  brand: { badge: 'border-brand-muted bg-brand-soft text-brand', dot: 'bg-brand' },
  success: { badge: 'border-success-line bg-success-soft text-success-ink', dot: 'bg-success' },
  warning: { badge: 'border-warning-line bg-warning-soft text-warning-ink', dot: 'bg-warning' },
  danger: { badge: 'border-danger-line bg-danger-soft text-danger-ink', dot: 'bg-danger' },
}

/** Short label with a colored dot; the text always says the state, the color only helps. */
export function Badge({ tone = 'neutral', children }: BadgeProps) {
  const classes = TONE_CLASSES[tone]
  return (
    <span
      className={classNames(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        classes.badge,
      )}
    >
      <span aria-hidden className={classNames('size-1.5 rounded-full', classes.dot)} />
      {children}
    </span>
  )
}
