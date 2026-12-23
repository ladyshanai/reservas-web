import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

export interface MetricCardProps {
  readonly icon: LucideIcon
  readonly label: string
  readonly value: number
  /** Whether it is about today or accumulated: "Hoy", "Acumulado". */
  readonly period: string
  /** Section that shows what was counted, already filtered. */
  readonly to: string
}

/** One number of the business; the whole card leads to its detail. */
export function MetricCard({ icon: Icon, label, value, period, to }: MetricCardProps) {
  return (
    <Link
      to={to}
      className="focus-ring flex h-full flex-col gap-2 rounded-xl border border-line bg-surface p-4 shadow-xs transition-colors hover:border-line-strong hover:bg-surface-muted"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Icon aria-hidden className="size-5" />
        </span>
        <span className="text-xs font-medium text-ink">{period}</span>
      </span>{' '}
      <span className="text-2xl font-semibold tracking-tight text-ink tabular-nums">{value}</span>{' '}
      <span className="text-sm text-ink">{label}</span>
    </Link>
  )
}
