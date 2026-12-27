import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { classNames } from '../ui/classNames'

type OutcomeTone = 'success' | 'warning' | 'brand' | 'neutral'

const TONES: Record<OutcomeTone, string> = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning-ink',
  brand: 'bg-brand-soft text-brand',
  neutral: 'bg-surface-muted text-ink-muted',
}

export interface OutcomeHeaderProps {
  readonly icon: LucideIcon
  readonly tone: OutcomeTone
  readonly title: string
  readonly children?: ReactNode
}

/**
 * How a booking or its payment ended up. It appears once the backend answers, without changing the page, so the focus
 * goes to its title as it would in a new one.
 */
export function OutcomeHeader({ icon: Icon, tone, title, children }: OutcomeHeaderProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [title])
  return (
    <header className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <span
          className={classNames(
            'flex size-12 shrink-0 items-center justify-center rounded-full',
            TONES[tone],
          )}
        >
          <Icon aria-hidden className="size-6" />
        </span>
        <h1
          ref={heading}
          tabIndex={-1}
          className="min-w-0 text-2xl font-semibold tracking-tight text-ink outline-none sm:text-3xl"
        >
          {title}
        </h1>
      </div>
      {children && <p className="text-ink-muted">{children}</p>}
    </header>
  )
}
