import type { ReactNode, Ref } from 'react'
import { classNames } from './classNames'

export interface PageHeaderProps {
  readonly title: string
  readonly description?: ReactNode
  /** Main actions of the page, at the right on desktop and below on phones. */
  readonly actions?: ReactNode
  /** Something above the title, e.g. a "Volver" link. */
  readonly before?: ReactNode
  /** Smaller title and spacing, for the admin panel (its top bar already says where you are). */
  readonly isCompact?: boolean
  /** To move the focus to the title, when the content changes without changing the page. */
  readonly titleRef?: Ref<HTMLHeadingElement>
}

/** The page's h1 with its description and actions. */
export function PageHeader({
  title,
  description,
  actions,
  before,
  isCompact = false,
  titleRef,
}: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4">
      {before}
      <div
        className={classNames(
          'flex flex-col sm:flex-row sm:items-end sm:justify-between',
          isCompact ? 'gap-3' : 'gap-4',
        )}
      >
        <div className={classNames('flex flex-col', isCompact ? 'gap-0.5' : 'gap-1.5')}>
          <h1
            ref={titleRef}
            tabIndex={titleRef ? -1 : undefined}
            className={classNames(
              'font-semibold tracking-tight text-ink outline-none',
              isCompact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl',
            )}
          >
            {title}
          </h1>
          {description && (
            <p className={classNames('text-ink-muted', isCompact ? 'text-sm' : 'text-base')}>
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  )
}
