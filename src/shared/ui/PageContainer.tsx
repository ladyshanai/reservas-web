import type { ReactNode } from 'react'
import { classNames } from './classNames'

export interface PageContainerProps {
  /** "narrow" for forms and booking flows (easier to read), "wide" for grids. */
  readonly width?: 'narrow' | 'wide'
  readonly children: ReactNode
}

/** Centers a public page's content with a comfortable reading width. */
export function PageContainer({ width = 'narrow', children }: PageContainerProps) {
  return (
    <div
      className={classNames(
        'mx-auto flex w-full flex-col gap-6',
        width === 'narrow' ? 'max-w-2xl' : 'max-w-5xl',
      )}
    >
      {children}
    </div>
  )
}
