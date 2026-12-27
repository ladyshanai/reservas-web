import { useCountdown } from '../hooks/useCountdown'

export interface CountdownProps {
  readonly label: string
  /** ISO instant, as the backend sends it. */
  readonly deadline: string
  readonly onFinish?: () => void
  readonly clockOffsetMs?: number
}

/** Minutes left at which a screen reader says it; every second would make the page unusable. */
const ANNOUNCED_MINUTES = [5, 1]

function clock(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  const parts = hours > 0 ? [hours, minutes, seconds % 60] : [minutes, seconds % 60]
  return parts.map((part) => String(part).padStart(2, '0')).join(':')
}

function announcement(seconds: number): string {
  const minutes = ANNOUNCED_MINUTES.findLast((limit) => seconds > 0 && seconds <= limit * 60)
  if (minutes === undefined) return ''
  return minutes === 1 ? 'Queda menos de 1 minuto' : `Quedan menos de ${minutes} minutos`
}

/** Time left to do something, on screen as 24:18. */
export function Countdown({ label, deadline, onFinish, clockOffsetMs }: CountdownProps) {
  const seconds = useCountdown(deadline, onFinish, clockOffsetMs)
  return (
    <>
      <span role="timer" aria-label={label} className="text-3xl font-bold tabular-nums">
        {clock(seconds)}
      </span>
      <span role="status" className="sr-only">
        {announcement(seconds)}
      </span>
    </>
  )
}
