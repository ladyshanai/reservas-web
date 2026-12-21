import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { classNames } from './classNames'

type AlertTone = 'error' | 'warning' | 'success' | 'info'

export interface AlertProps {
  readonly tone?: AlertTone
  readonly title?: string
  readonly children: ReactNode
}

const TONES: Record<AlertTone, { readonly classes: string; readonly icon: LucideIcon }> = {
  error: { classes: 'border-danger-line bg-danger-soft text-danger-ink', icon: CircleAlert },
  warning: { classes: 'border-warning-line bg-warning-soft text-warning-ink', icon: TriangleAlert },
  success: { classes: 'border-success-line bg-success-soft text-success-ink', icon: CircleCheck },
  info: { classes: 'border-brand-muted bg-brand-soft text-ink', icon: Info },
}

/**
 * Message with an icon per tone (not only color). Errors are announced right away by screen
 * readers; other tones are announced politely.
 */
export function Alert({ tone = 'info', title, children }: AlertProps) {
  const { classes, icon: Icon } = TONES[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={classNames('flex gap-3 rounded-lg border px-4 py-3 text-sm', classes)}
    >
      <Icon
        aria-hidden
        className={classNames('mt-0.5 size-4 shrink-0', tone === 'info' && 'text-brand')}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  )
}
