import type { ReactNode } from 'react'
import { classNames } from './classNames'

type AlertTone = 'error' | 'success' | 'info'

export interface AlertProps {
  readonly tone?: AlertTone
  readonly children: ReactNode
}

const TONE_CLASSES: Record<AlertTone, string> = {
  error: 'border-red-300 bg-red-50 text-red-800',
  success: 'border-green-300 bg-green-50 text-green-800',
  info: 'border-blue-300 bg-blue-50 text-blue-900',
}

/** Errors are announced right away by screen readers; other tones are announced politely. */
export function Alert({ tone = 'info', children }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={classNames('rounded-lg border px-3 py-2 text-sm', TONE_CLASSES[tone])}
    >
      {children}
    </div>
  )
}
