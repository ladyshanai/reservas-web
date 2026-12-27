import { ChevronRight } from 'lucide-react'
import { useEffect, useRef, type FormEvent, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { Alert, BackLink, Button, PageContainer, PageHeader, Stepper } from '../ui'

export interface WizardStep {
  /** Name in the progress, e.g. "Datos de contacto". */
  readonly name: string
  readonly title: string
  readonly description?: string
}

export interface BookingWizardProps {
  readonly steps: readonly WizardStep[]
  readonly current: number
  /** Back to the previous step; the first one has a link to the services instead. */
  readonly onBack: () => void
  /** Continue, or send on the last step. It is the submit of the form, so Enter works too. */
  readonly onNext: () => void
  readonly nextLabel?: string
  readonly isSending?: boolean
  readonly error?: string
  /** Room for two columns on wide screens. */
  readonly isWide?: boolean
  readonly children: ReactNode
}

function firstInvalid(form: HTMLElement | null) {
  return form?.querySelector<HTMLElement>('[aria-invalid="true"]')
}

/** Frame of a booking made in steps: progress, title, error and buttons. What each step asks is up to the service. */
export function BookingWizard({
  steps,
  current,
  onBack,
  onNext,
  nextLabel = 'Continuar',
  isSending = false,
  error,
  isWide = false,
  children,
}: BookingWizardProps) {
  const { key: historyEntry } = useLocation()
  const title = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const shown = useRef(current)
  // A new step is like a new page: the focus goes to what has to be fixed, or to its title.
  useEffect(() => {
    if (shown.current === current) return
    shown.current = current
    const invalid = firstInvalid(form.current)
    if (invalid) invalid.focus()
    else title.current?.focus({ preventScroll: true })
  }, [current])
  // The error is at the top, and the button that caused it at the bottom. Also after going back to a step,
  // because the browser returns to where it was scrolled.
  useEffect(() => {
    if (error && !firstInvalid(form.current)) window.scrollTo(0, 0)
  }, [error, historyEntry])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onNext()
  }
  const step = steps[current]

  return (
    <PageContainer width={isWide ? 'wide' : 'narrow'}>
      <Stepper steps={steps.map(({ name }) => name)} current={current} />
      <PageHeader
        before={current === 0 && <BackLink to="/">Volver a servicios</BackLink>}
        title={step.title}
        description={step.description}
        titleRef={title}
      />
      {error && <Alert tone="error">{error}</Alert>}
      <form ref={form} className="flex flex-col gap-6" onSubmit={submit} noValidate>
        {children}
        <div className="flex gap-3 sm:justify-end">
          {current > 0 && (
            <Button
              variant="secondary"
              size="lg"
              className="!w-auto"
              disabled={isSending}
              onClick={onBack}
            >
              Volver
            </Button>
          )}
          <Button
            type="submit"
            size="lg"
            className="min-w-0 flex-1 sm:flex-none"
            isLoading={isSending}
          >
            {nextLabel}
            <ChevronRight aria-hidden className="size-4 shrink-0" />
          </Button>
        </div>
      </form>
    </PageContainer>
  )
}
