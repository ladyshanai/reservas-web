import { classNames } from './classNames'

export interface SkeletonProps {
  /** Size and shape, e.g. "h-4 w-32". */
  readonly className?: string
}

/** Grey placeholder while content loads; hidden from screen readers (pair it with a Spinner or a status text). */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={classNames('block animate-pulse rounded-md bg-line', className)}
    />
  )
}
