import { useEffect, useRef, type ReactNode } from 'react'
import { formatDeadline } from '../format/dates'
import { useToday } from '../hooks/useToday'
import { BookingCodeCard } from './BookingCodeCard'
import type { AccessCode } from './types'

export interface AccessCodeResultProps {
  readonly code: AccessCode
  /** How to use it. */
  readonly children: ReactNode
}

/** An access code just made. It is shown this once: afterwards nobody can read it again. */
export function AccessCodeResult({ code, children }: AccessCodeResultProps) {
  const today = useToday()
  const region = useRef<HTMLDivElement>(null)
  // The button that asked for it is gone, and the focus with it: move it here so the code is read out.
  useEffect(() => region.current?.focus(), [])
  return (
    <div ref={region} tabIndex={-1} className="flex flex-col gap-4 outline-none">
      <BookingCodeCard code={code.accessCode} title="Código de acceso" label="Código de acceso" />
      <p className="text-sm font-medium text-ink">
        Sirve una sola vez, hasta las {formatDeadline(code.expiresAt, today)}.
      </p>
      {children}
    </div>
  )
}
