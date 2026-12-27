import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

/** What a history entry remembers: only the number of the step, never what the customer wrote. */
interface StepEntry {
  readonly visit: string
  readonly step: number
}

/** Entries of another visit (a reload loses the data) are the first step. */
function stepOf(state: unknown, visit: string): number {
  const entry = state as Partial<StepEntry> | null
  return entry?.visit === visit && typeof entry.step === 'number' ? entry.step : 0
}

/**
 * Steps of a booking. Each one is an entry of the browser history, always one after the other, so the phone's Back
 * button returns to the previous step and what was typed stays in the page.
 *
 * @param canGoOn whether the first step is still complete; when it stops being so, it goes back to it
 */
export function useWizardSteps(canGoOn: boolean) {
  const { state, pathname } = useLocation()
  const navigate = useNavigate()
  const [visit] = useState(() => String(Date.now()))
  const asked = stepOf(state, visit)

  useEffect(() => {
    if (!canGoOn && asked > 0) void navigate(-asked)
  }, [canGoOn, asked, navigate])

  return {
    current: canGoOn ? asked : 0,
    goNext: () => {
      const entry: StepEntry = { visit, step: asked + 1 }
      void navigate(pathname, { state: entry })
    },
    /** Only to a step already done. */
    goBackTo: (step: number) => {
      if (step < asked) void navigate(step - asked)
    },
  }
}
