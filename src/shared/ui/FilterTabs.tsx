import { useEffect, useRef } from 'react'
import { classNames } from './classNames'
import { TABS_LIST_CLASSES, TABS_SCROLL_CLASSES, tabClasses } from './tabStyles'

export interface FilterTab<T extends string> {
  readonly value: T
  readonly label: string
  /** How many items it has; left out while it is not known. */
  readonly count?: number
}

export interface FilterTabsProps<T extends string> {
  /** Accessible name of the group, e.g. "Estado". */
  readonly label: string
  readonly tabs: readonly FilterTab<T>[]
  readonly value: T
  readonly onChange: (value: T) => void
}

/** Quick filter of a list in the same page: one option pressed at a time, with its counter. */
export function FilterTabs<T extends string>({ label, tabs, value, onChange }: FilterTabsProps<T>) {
  const activeTab = useRef<HTMLButtonElement>(null)
  const hasCounts = tabs.some((tab) => tab.count !== undefined)
  // The tabs scroll sideways: the pressed one is always in sight, also after the counters widen
  // them (jsdom has no scrollIntoView).
  useEffect(() => {
    activeTab.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [value, hasCounts])

  return (
    <div role="group" aria-label={label} className={TABS_SCROLL_CLASSES}>
      <div className={TABS_LIST_CLASSES}>
        {tabs.map((tab) => {
          const isActive = tab.value === value
          return (
            <button
              key={tab.value}
              ref={isActive ? activeTab : undefined}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange(tab.value)}
              className={tabClasses(isActive)}
            >
              {tab.label}{' '}
              {tab.count !== undefined && (
                <span
                  className={classNames(
                    'min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums',
                    isActive ? 'bg-brand text-on-brand' : 'bg-surface-muted text-ink',
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
