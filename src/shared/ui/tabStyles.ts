import { classNames } from './classNames'

/** Look of a tab, shared by the ones that are pages (NavTabs) and the ones that filter (FilterTabs). */
export function tabClasses(isActive: boolean): string {
  return classNames(
    'focus-ring-inset -mb-px flex min-h-11 items-center gap-2 rounded-t-lg border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors',
    isActive
      ? 'border-brand text-brand'
      : 'border-transparent text-ink-muted hover:border-line-strong hover:text-ink',
  )
}

/** Tabs scroll sideways on narrow screens instead of wrapping. */
export const TABS_SCROLL_CLASSES = '-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0'
export const TABS_LIST_CLASSES = 'flex min-w-max gap-1 border-b border-line'
