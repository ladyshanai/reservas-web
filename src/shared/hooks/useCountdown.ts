import { useEffect, useEffectEvent, useState } from 'react'

const SECOND_MS = 1_000

/**
 * Whole seconds left until a moment the backend set, never below 0. It is only a clock on screen: when it ends,
 * `onFinish` runs once so the page can ask the backend what really happened.
 *
 * @param clockOffsetMs how far ahead the server's clock is from the one of this device
 */
export function useCountdown(deadline: string, onFinish?: () => void, clockOffsetMs = 0): number {
  const [now, setNow] = useState(() => Date.now())
  const end = Date.parse(deadline) - clockOffsetMs
  // The timer is not restarted when the page renders again with another function.
  const finish = useEffectEvent(() => onFinish?.())

  useEffect(() => {
    // The time is read from the clock on every tick: a phone that slept shows the right one when it wakes up.
    const timer = window.setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= end) {
        window.clearInterval(timer)
        finish()
      }
    }, SECOND_MS)
    return () => window.clearInterval(timer)
  }, [end])

  return Math.max(0, Math.ceil((end - now) / SECOND_MS))
}
