import type { HTMLAttributes, ReactNode } from 'react'
import { classNames } from './classNames'

type CardPadding = 'none' | 'md' | 'lg'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  readonly padding?: CardPadding
}

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: '',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
}

export function Card({ padding = 'md', className, ...rest }: CardProps) {
  return (
    <div
      className={classNames(
        'rounded-xl border border-line bg-surface shadow-xs',
        PADDING_CLASSES[padding],
        className,
      )}
      {...rest}
    />
  )
}

export interface CardHeaderProps {
  readonly title: string
  readonly description?: ReactNode
  /** Buttons or links at the right (below the title on phones). */
  readonly actions?: ReactNode
  /** Heading level that fits the page outline. */
  readonly as?: 'h2' | 'h3'
  readonly titleId?: string
}

/** Title, optional description and actions at the top of a card or a section. */
export function CardHeader({
  title,
  description,
  actions,
  as: Heading = 'h2',
  titleId,
}: CardHeaderProps) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-1">
        <Heading id={titleId} className="text-base font-semibold tracking-tight text-ink">
          {title}
        </Heading>
        {description && <p className="text-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
